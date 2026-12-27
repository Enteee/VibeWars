# Earth Prayers, board C: the dust (#5982)

Board: `5273-earth-dust-study.png`, drawn by
`scripts/assets/5273-earth-dust-study.mjs` with
`scripts/assets/earth-dust-vocab.mjs`. Values at rank 12.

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

| skill                 | sign on the hem                                                             | the cast carries                 | the end                                                     |
| --------------------- | --------------------------------------------------------------------------- | -------------------------------- | ----------------------------------------------------------- |
| Staggering Force      | dark cracks through the lobes                                               | sand slap (earth)                | a piece splits on each foe's chest: Cracked Armor           |
| Dust Cloak            | loose grains adrift at 0.35 to 0.65 r                                       | sand slap (earth)                | a band of sand across each foe's face: Blind                |
| Aura of Thorns        | barbs standing out, r+2 to r+6                                              | barbs (Bleeding)                 | three barbs in the ground at each foe's feet: Crippled      |
| Mirage Cloak          | two pale ghosts of the hem, 6 u either side, under the body                 | sand slap (earth)                | crumbles                                                    |
| Veil of Thorns        | thin barbed strands crossing up both flanks, inside the rim                 | barbs (piercing)                 | crumbles                                                    |
| Ebon Dust Aura, elite | the crust itself black (`#15121a`, `#3a2f48`), edged in the glint `#d8c8f0` | black grains at the face (Blind) | black grains lift off her eyes and fall, only when it cured |
| Armor of Sanctity     | smooth scales, one lit line on the top edge                                 | the ring to 40 u only (Weakness) | crumbles                                                    |
| Mystic Sandstorm      | none worn                                                                   | the Elementalist's Sandstorm     | its own thinning                                            |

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
   ground art holds and goes. Times in § Reduced motion.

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
- **Only Ebon Dust Aura's cast carries an area.** It has a `skill.area`
  (`catalog/dervish.ts:2739`, `AREA_NEARBY` round the caster), logged with
  its cast (`match/simulation.ts:6229`): there `frame.at` is her feet and
  `frame.radius` 81. The other six have none, so on their casts `frame.at`
  is a hit and `frame.radius` the actor's. No end message has one: none
  of their triggers sets `logsArea`. The ring draws from `casterFeet` at
  `AREA_NEARBY` or `AREA_ADJACENT` on all seven, and `bounds` must cover
  both cases.
- **She is a hit of her own cast once the hem ships.** `signatureStrikeOf`
  marks the target of any applied status with an `onBody` look
  (`combat-feedback.ts:435`), so all seven casts hold her in `frame.hits`,
  `marked`. Landings skip `hit.marked` (`arcane-burden.ts:748` tests it),
  or sand and thorns land on her too. With no foe near, `frame.hits` is her
  alone: the ring and the hem play, no landing does.
- **Mystic Sandstorm would get no gusts**: `pulseTimes`
  (`skill-signatures.ts:787`) reads only top-level effects, and both storms
  sit inside an `if` (`catalog/dervish.ts:1040`), so it returns none. It
  must look into the branches and take the count from the duration.

Slices, lane `area:render-5`, after #5976: **C1** the hem, the signs, their
ends, `releasedBy`, the cast ring and its landings (`takes` declines the end
messages); **C2** the end payoffs, Ebon's cure and the sandstorm.

### Gaps, named

- **`releasedBy`** is the one new frame field, render-side only (above).
- **`pulseTimes`** misses effects inside an `if`; C2 fixes it for the storm.
- **Ebon Dust Aura's cast also gets the generic area flash**
  (`combat-feedback.ts:931`): the team-coloured disc every skill with an
  area gets, a 12% fill and a 2 px line for 0.4 s at the same 81 u. The
  other six do not. It stays, as under every area skill. It is drawn over
  `paintGround` (the floor band's body), so its line crosses the black ring
  where the ring comes to rest; the run out from her feet reads inside it.
  The board's rows do not draw it.
- **The storm's doubling** has no mark: the ground effect's life is the tell.

## Beside boards

- **Earth's worn marks** (`5273-earth-statuses-study.md`): the rule, the dark
  edge, r+6 and the 600 ms end are theirs. The material and the hem are new.
- **Scythe Mastery A and B** (`5273-steel-scythes-study.md`,
  `5273-steel-releases-study.md`): the sand pair and B's ring, unchanged. B's
  "sand shroud" is this hem.
- **Earth's areas** (`5273-earth-areas-study.md`): `SANDSTORM`, unchanged.

## The prayer board plan

`catalog/dervish.ts` has 85 skills: Scythe Mastery 17 (boards A and B, done),
Earth Prayers 17, Mysticism 27, Wind Prayers 23, no attribute 1 (Enchanted
Haste).

| board   | line          | skills                                                                                                                                                        |
| ------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C       | Earth Prayers | 8: this board                                                                                                                                                 |
| D       | Earth Prayers | 9: Mystic Regeneration, Fleeting Stability, Vital Boon, Conviction, Vow of Strength, Sand Shards, Shield of Force, Signet of Pious Light, Pious Concentration |
| E, F, G | Mysticism     | 27, split by their own studies                                                                                                                                |
| H, I    | Wind Prayers  | 23, split by their own studies, and Enchanted Haste on the last                                                                                               |

## Reads apart

- **The seven** (row 9, panel 1): the hem says a Dervish's Earth prayer.
  Black, barbs and ghosts read at game zoom; the other four need a look, and
  the icons name them.
- **Staggering Force from Dust Cloak**: one cast, two signs, two ends: split
  on the chest, or a band on the face.
- **The two Blinds**: Dust Cloak's is one sand band, Ebon Dust Aura's a
  scatter of black grains.
- **Thorns in the body bleed or pierce; thorns in the ground cripple.**
- **Earth's armours** (row 9, panel 2): ochre shoulders, grey skin, grey
  haze, grey shins. Only the hem is pale sand in a band at the feet.
- **Holy** (row 9, panel 4): light with no outline, from above, against
  matter with a dark edge. Armor of Sanctity stays matte.
- **Mystic Sandstorm from Sandstorm**: they do not read apart, on purpose.

## The stack

Row 10. Four prayers are one hem and four signs, each in its own place. All
seven are crowded but stay inside r+6. With Armor of Earth the chest plate
stops above the hem. The hem and its signs are the screen's and never turn;
the split plate and the bands at the eyes turn with the foe. Nothing on the
hem comes near the bar line (r+8).

**Load** (row 12): three Dervishes in one second are three ground rings, each
gone 100 ms after it arrives, and one landing a body for each cast. Their
ends are short straight lines, 200 ms.

## Floors

Row 11. On wet sand and sandstone the grains are near the floor in hue, and
the shade line and dark edge hold them. On grass and in the hall the black
ring is the weakest mark; every fourth grain is the glint, and the grains at
the eyes and the Blind icon carry the hit.

## Reduced motion

Row 12, panels 3 and 4. An impact's air art is cut at `STILL_FLASH`, 0.15 s
(`capped`, `signature-kit.ts:59`), so every landing stands still for 150 ms
with the ring at its reach. The hem is whole at once. The end is one frame of
the lumps on the ground for its 600 ms. The storm's ground holds, then goes.

## Out of scope

Any `.ts` under `apps/web/src/render`; catalogue, status or wire changes;
board D, Mysticism and Wind Prayers beyond the counts; Scythe Mastery's A and
B; the Elementalist's Sandstorm; the status icons; the brass ring. Player
docs: none, an art study.
