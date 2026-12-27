# Wind Prayers, board H: the winds (#5988)

Board: `5273-water-winds-study.png`, drawn by
`scripts/assets/5273-water-winds-study.mjs` with
`scripts/assets/water-wind-vocab.mjs`. Values at rank 12.

## Family language

**The ruling (Q352, operator, 2026-12-25): Wind Prayers are the Water
family**, Earth Prayers Earth, Mysticism Holy.

The Elementalist's Water is ice: heavy, faceted, and it shatters. The
Dervish's is **a wind**: Water's mist `#dbe6e8` with a rime-white lit side
and a teal shaded side, always a soft tapering curve. It never breaks; it
blows away. Facets and shatter stay the Elementalist's, with one exception:
Whirling Charge deals cold, so it borrows the shard.

- **The collar** is the one shared mark: a band of mist on the shoulders,
  0.56 to 0.94 TAU, 0.70 r to 0.94 r, seven rime teeth on it. One however
  many are worn. Earth's hem holds the south arc, so both read on one body.
- **The tail** is the speed cue: one broad curved lick, 2 r long, off the
  back of a moving body and under it.

## The thirteen

| skill                   | sign                                     | what fires                                                               | the end                                   |
| ----------------------- | ---------------------------------------- | ------------------------------------------------------------------------ | ----------------------------------------- |
| Harrier's Haste, tail   | one talon at the front                   | on a moving foe: one talon's rake on the near side                       | unwinds                                   |
| Whirling Charge, tail   | three shards, in the tail when she moves | three shards in each other foe near the struck one                       | gone at once on the hit; run out, unwinds |
| Featherfoot Grace, tail | three feathers low on each flank, to r+6 | nothing                                                                  | unwinds                                   |
| Enchanted Haste, tail   | none, the plain collar                   | nothing                                                                  | unwinds; cut short, a mote blows off too  |
| Harrier's Grasp         | two talons either side of the front      | cast: a mote off her per condition; on a moving foe: talons on its heels | unwinds                                   |
| Grenth's Grasp, elite   | two dark fingers a side                  | attack skill: three dark fingers at the feet, a mote over per condition  | unwinds                                   |
| Guiding Hands           | rime on the scythe's blade               | cast: a mote off her if she was Blind                                    | the rime goes with the last attack        |
| Onslaught, elite        | two gusts a flank, swept to the facing   | nothing                                                                  | unwinds                                   |
| Zealous Vow, elite      | a hollow drop on the chest               | a paid hit fills it, 80 ms, and it drains in 300 ms                      | unwinds                                   |
| Signet of Mystic Speed  | a rime coin on the left flank, no collar | nothing                                                                  | the coin fades, 300 ms                    |
| Attacker's Insight      | a lens at the brow                       | a block lights it, 250 ms                                                | a ribbon to each adjacent foe: limp wisps |
| Vow of Piety            | a second fold under the collar           | a renewal: one white light round the fold, 400 ms                        | unwinds                                   |
| Lyssa's Haste           | three dashes turning, 3 s a turn         | cast: a closed ring to 40 u, frost on the hands of a foe it interrupted  | a ribbon to each adjacent foe: the frost  |

## Decisions on the open points

1. **The wind**: the collar, high, in Water's palette (above). Each sign has
   its own place, so any set can stack.
2. **The speed cue**: the tail, on `moving`, for the four that make her
   faster (the card says five; the statuses have four). The same for 25 %
   and 33 %, and one for two speeds at once. It needs no wire field.
3. **The hunt**: the answer is on the foe, over the scythe's own bite; the
   swing does not change. Whirling Charge ends on the hit: test
   `endedBySwing` **or** `spentBy` with an attack skill.
4. **The counts**: a mark stays whole until its end. The renewal is the light
   round the fold. A recast of the vow while worn shows it too.
5. **The ends that strike** have no ring: straight ribbons, 150 ms, to each
   foe struck, where Lyssa's cast is a closed ring. That is board C's rule.
   The interrupt cue stays, and the frost adds whose it was. For Onslaught
   and the signet the mark alone is enough.
6. **The spend**: B's ring stands alone and the collar is gone at once; the
   payoff still fires and draws.
7. **The stack**: one collar, one tail, and each sign in its place.

## Reads apart

- **From the Elementalist's Water**: that sits all over the body and at the
  feet; this is one band high up, and a tail.
- **From a stance**: three straight lines and a pale ring, against one curve
  and a collar. Worn together, the lines are faint on the tail and the pale
  ring tells.
- **From Earth and Holy**: the hem is at the south; Holy is light with no edge.
- **At game zoom** talons, fingers, plumes and coin read at once. The lens,
  dashes, gusts, fold and drop need a look, and the icons name them.

## The stack

Row 12. The collar, plumes, fold, drop and coin are the screen's; the talons,
fingers, gusts, lens and tail turn with her. Facing north, the front signs lie
over the collar. Plumes reach r+6 and stay clear of the bar line (r+8). Going
south, the tail passes behind the bar, as the stance lines do.

## Floors

Row 13. River ice is the risk, mist on ice: the teal side holds the tail and
the ring. Wet sand is close in value and held the same way. On grass and in
the hall Grenth's fingers are the weak mark, held by their pale edge.

**Load** (row 14): four running Dervishes are four tails, under every body and
gone when they stop.

## Reduced motion

A short still tail, 0.7 r, while she moves. The dashes, the light and the drop
hold still. The ring stands at 40 u for 150 ms. The end is one frame of the
loose collar for 300 ms, and the ribbons are not drawn, only what they leave.

## For the renderer

Read at `7e6f897840`. All worn marks are `onBody` art with an `end`; one owner
among `worn` paints the collar and tail, as `arcane-burden.ts` `ownerOf`.

| what                         | hook     | keys on                                                                                                                                     |
| ---------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| collar, signs, tail          | `onBody` | `worn`, `moving`, `facing`, `startedAt`                                                                                                     |
| Guiding Hands' blade         | `onBody` | `wantsTip`                                                                                                                                  |
| Zealous Vow's drop           | `onBody` | `firedAt`. Its Energy is a message of its own on her, never a hit's `energyGained`; `takes` declines it                                     |
| Attacker's Insight's lens    | `onBody` | `guardBeat`                                                                                                                                 |
| Vow of Piety's light         | `onBody` | `renewedAt`                                                                                                                                 |
| the cast's motes             | `impact` | `casterRemoved` with `casterRemovedOnly`                                                                                                    |
| Harrier's Haste's rake       | `impact` | a message of its own under its id, only when the struck foe was moving: draw on a hit with `damage`; the cast has none, `takes` declines it |
| Harrier's Grasp, Grenth's    | `impact` | the hit's `applied` holds `crippled`; Grenth's motes are `casterRemoved`                                                                    |
| Whirling Charge's cold       | `impact` | a message of its own, without the struck foe: draw on each hit, no ring                                                                     |
| Lyssa's cast against its end | `impact` | `casterApplied` holds `lyssas-haste` at the cast only; frost on a hit's `interrupted`                                                       |
| Attacker's Insight's end     | `impact` | a hit's `applied` holds `weakness`                                                                                                          |
| Enchanted Haste cut short    | `impact` | `casterRemoved`, no hit: `casterRemovedOnly`                                                                                                |

- **No message here carries an area.** None of the thirteen has a
  `skill.area` and none of their triggers sets `logsArea`, so `frame.at` is a
  hit and `frame.radius` the actor's, and no generic area flash plays. Lyssa's
  ring draws from `casterFeet` at `AREA_ADJACENT`, and `bounds` covers it.
- **She is a hit of her own cast.** `signatureStrikeOf` marks the target of
  any applied status with an `onBody` look (`combat-feedback.ts:435`), so once
  the collar ships she is in `frame.hits`, `marked`. Nothing drawn per hit
  lands on her: skip `hit.marked`, as `arcane-burden.ts:748` does. Lyssa's
  cast with no foe near is the ring alone.
- **Harrier's Haste's 10 is a rider** (`applyRiders`, `weapon-attack.ts:1002`):
  its damage sits in `if target-moving` (`statuses/dervish.ts:314`) and a rider
  that made no event sends nothing, so the message is the motion test.
- **Whirling Charge ends as `status-expired`** in the swing's message
  (`countHit`, `weapon-attack.ts:940`), not as a removal.
- **Guiding Hands' last attack** ends it the same way
  (`spendUnblockableAttack`, `weapon-attack.ts:1196`), hit or miss.
- **An end that struck nobody and cured nothing sends no message**
  (`triggers.ts:677`): the collar only unwinds.

Slices, lane `area:render-5`, after the Mysticism slices: **H1** the collar,
the tail, the thirteen signs and the plain ends; **H2** the hunt's answers,
Whirling Charge's cold, the cast motes, the drop, the lens and the light;
**H3** the ends that strike, Lyssa's ring and Enchanted Haste's cure.

### Gaps, named

- **`releasedBy`**, the render-side field board C names: a scythe's spend is a
  `status-removed`, which `SpentEnds` (`guard-beats.ts:183`) does not read.
- **The counts** (`unblockableLeft` and the trigger and use counts) are not on
  the wire. Not wanted.

## The Wind Prayers board plan

23 skills of `dervish.wind-prayers`, and Enchanted Haste of no attribute.

| board | skills                                                                                                                                                                                                                             |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| H     | 13: this board. Enchanted Haste joins it, since a speed is all it is                                                                                                                                                               |
| I     | 11, the cold and the mending: Grenth's Aura, Grenth's Fingers, Rending Aura, Mystic Twister, Winds of Disenchantment, Test of Faith, Pious Restoration, Natural Healing, Mystic Healing, Dwayna's Touch, Signet of Pious Restraint |

## Beside boards

- **Water's statuses and strikes** (`5273-water-statuses-study.md`,
  `5273-water-strikes-study.md`): the palette, the mist and the shard.
- **Earth dust** (`5273-earth-dust-study.md`): the hem, and the rule that a
  ring is a cast and straight lines are an end.
- **Scythes and stances** (`5273-steel-scythes-study.md`,
  `5273-steel-releases-study.md`, `5273-steel-stances-study.md`): the scythe,
  B's ring, the stance ring and lines, unchanged.

## Out of scope

Any `.ts` under `apps/web/src/render`; catalogue, status or wire changes;
board I beyond its list; the looks of Crippled and Weakness; the stance lines
and the brass ring. Player docs: none, an art study.
