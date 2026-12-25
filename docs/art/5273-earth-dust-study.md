# Earth Prayers, board C: the dust (#5982)

DRAFT: decisions and findings settled; the board, vocab and the sections
marked TODO are not made yet.

## Family language

**The ruling (Q352, operator, 2026-12-25): Earth Prayers are the Earth
family, Mysticism the Holy family, Wind Prayers the Water family.**

Earth puts a material on a body, crusted on, and it comes off in pieces
(`5273-earth-statuses-study.md`). The Dervish's material is **sand**, the
scythe's own pair (grain `#d6bf8e` over shade `#7d6744`), here packed into
a crust with Earth's dark edge `#1f1c18`. Worn, it is Earth; loose, it is
the scythe's sand. No ochre, no granite, no puff: those stay the
Elementalist's, so the scythes study's "Not Earth's" still holds.

**The hem** is the one shared mark: a crust of five lobes on the hem of the
robe, the south arc of the body from 0.06 to 0.44 TAU, 0.68 r to r. Armor
of Earth holds the shoulders, chest and nape, so both read on one body.
Stone Sheath's shins, Iron Mist and Grasping Earth's clods share the
height; they are grey or brown on it.

## The eight

| skill                 | sign on the hem                                             | the cast carries                 | the end                                                     |
| --------------------- | ----------------------------------------------------------- | -------------------------------- | ----------------------------------------------------------- |
| Staggering Force      | dark cracks through the lobes                               | sand slap (earth)                | a piece splits on each foe's chest: Cracked Armor           |
| Dust Cloak            | loose grains adrift at 0.35 to 0.65 r                       | sand slap (earth)                | a band of sand across each foe's face: Blind                |
| Aura of Thorns        | barbs standing out, r+2 to r+6                              | barbs (Bleeding)                 | three barbs in the ground at each foe's feet: Crippled      |
| Mirage Cloak          | two pale ghosts of the hem, 4 u either side, under the body | sand slap (earth)                | crumbles                                                    |
| Veil of Thorns        | thin barbed strands crossing up both flanks, inside the rim | barbs (piercing)                 | crumbles                                                    |
| Ebon Dust Aura, elite | the crust itself black (`#15121a`, `#3a2f48`)               | black grains at the face (Blind) | black grains lift off her eyes and fall, only when it cured |
| Armor of Sanctity     | smooth scales, one lit line on the top edge                 | the ring to 40 u only (Weakness) | crumbles                                                    |
| Mystic Sandstorm      | none worn                                                   | the Elementalist's Sandstorm     | its own thinning                                            |

## Decisions on the open points

1. **Material**: sand, crusted; the hem is the band (above).
2. **One cloud, seven ways**: at the cast one closed ring of sand grains
   runs from her feet to `nearby` (81 u; `adjacent`, 40 u, for Armor of
   Sanctity) in 250 ms while the hem forms on her in 400 ms. The ring is
   the same; what lands on each foe varies.
3. **Cast and end read apart by shape**: the cast is a closed ring, all
   round, whether or not a foe is there. The end has no ring: one piece of
   her hem flies straight to each foe it struck, and nowhere else. With no
   foe near, the hem only crumbles at her feet (Earth's 600 ms).
4. **The spend**: under a B scythe or Signet of Pious Light her own end
   beat paints nothing, B's ring stands alone; the end payoff's impact
   still flies its pieces. **`spentBy` cannot tell this today**, see below.
5. **The sandstorm**: the same `SANDSTORM` art, unchanged. It is placed at
   her feet and does not follow her. The doubling reads as 6 s, no tell.
6. **The stack**: one hem per body, drawn by the first worn of the seven
   (as `arcane-burden.ts` `ownerOf`), black if Ebon Dust Aura is worn; each
   other draws only its sign, and each sign has its own place.
7. **Reduced motion**: the hem whole at once, the ring at rest at its
   radius, the pieces already landed, the ends as stills; the storm's
   ground art holds and goes.

## For the renderer

Confirmed at `f826afb74f`:

- **Cast and end need no new field.** Both are messages under one id. The
  cast's `casterApplied` holds the enchantment's own id
  (`combat-feedback.ts:544`); the end's does not, and its hits' `applied`
  holds `cracked-armor`, `blind` or `crippled`. The end is fired at
  `match/simulation.ts:6827` (`fireEndTriggers`, `skills/triggers.ts:397`)
  and logged by `#logFired` (`:7081`).
- **Ebon Dust Aura has a third message**: its `onAttackHit` rider logs its
  extra damage under the same id (`applyRiders`, `weapon-attack.ts:1003`).
  It has neither `casterApplied` nor `casterRemoved`: `takes` declines it.
  Its cure is a `casterRemoved` holding `blind` with no hit, so the art sets
  `casterRemovedOnly`.
- **A spend is invisible to `OnBodyFrame`.** B's spend is a
  `status-removed`, and `SpentEnds` (`guard-beats.ts:183`) reads only
  `status-expired`, so `spentBy` stays null. Decision 4 needs a render-side
  `OnBodyFrame.releasedBy`: the skill of a message whose caster is the body
  and which removed the status. A new field, not a wider `spentBy`, so no
  existing look changes. No wire change.
- **Neither message carries an area**: the skills have no `skill.area` and
  the triggers no `logsArea`, so `frame.radius` is the actor's and
  `frame.at` a hit. The ring draws from `casterFeet` at `AREA_NEARBY` or
  `AREA_ADJACENT`.
- **Mystic Sandstorm would get no gusts**: `pulseTimes`
  (`skill-signatures.ts:787`) reads only top-level effects, and both storms
  sit inside an `if` (`catalog/dervish.ts:1040`), so it returns none. It
  must look into the branches and take the count from the duration.

Slices, lane `area:render-5`, after #5976: **C1** the hem, the signs, their
ends, `releasedBy`, the cast ring and its landings (`takes` declines the end
messages); **C2** the end payoffs, Ebon's cure and the sandstorm.

## TODO

Beside boards, The prayer board plan (17 + 17 + 27 + 23 + 1 = 85 counted and
confirmed; Enchanted Haste is the one with no attribute; C 8 and D 9 as the
issue lists), Reads apart, The stack, Floors, Gaps, Out of scope.
