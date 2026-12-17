# Holy: Healing Prayers enchantments: signature study (Monk slice 3, board B)

The third Monk slice of the signature skill visuals
([#5273](https://github.com/Enteee/VibeWars/issues/5273),
[ADR-0070](../adr/0070-signature-skill-visuals.md)), board B of three: the
thirteen Healing Prayers enchantments, the heals a body wears. Board A is
the [direct heals](5273-holy-healing-study.md); board C will be the party
heals, the ground areas, the signets and the resurrections. Row 0 is what
this board adds to the Holy language of the
[smiting](5273-holy-smiting-study.md), [statuses](5273-holy-statuses-study.md)
and healing boards. Each skill then has a row of four beats: the cast, the
worn look, the answer (the heal the enchantment gives when its moment
comes), and the end or the telling case. Row 14 puts the kit on the four
floors that test it, row 15 on the hall flagstone with the close-up, a 4v4
at game zoom and the reduced-motion stills, and row 16 proves the lamp and
the brand, the three regens, the three hands and the four heart-side lamps
read apart.

![Holy worn study](5273-holy-worn-study.png)

`node scripts/assets/5273-holy-worn-study.mjs` regenerates the board. 1.4
px per unit, bodies of radius 14 (`ACTOR_RADIUS`), Monk left in the friend
blue ring, ally right in the same ring. The renderer's bands are drawn in:
brass ring at r+2.5..r+4 with its upkeep mote, health bar at r+8..r+12,
cast bar at r+15..r+19. The shapes are in `holy-worn-vocab.mjs` on top of
`holy-mend-vocab.mjs`, `holy-status-vocab.mjs` and `holy-study-vocab.mjs`.

## Family language, continued

A Smiting enchantment is a **brand**: edged gold in the hex slot, harm
worn. A Healing Prayers enchantment is a **lamp**: a soft light with a
white heart `#fffaf0` in light `#ffe9b0`, no edge, in a place no Smiting
mark uses. Soft is help, edged is harm, as on board A.

- **The lamp** (row 0, first panel). 0.22 r at the heart side, (-0.5 r,
  -0.5 r) from the body's centre, inside the brass ring. One per body: a
  body wearing two heart-side enchantments shows the newer.
- **The breath** (second panel). Regeneration is the settle that does not
  stop: half the pips in motes `#ffd978` rising along the skin, at once.
  Healing Breeze's +8 is four motes, Mending's +3 two, Restful Breeze's +10
  five, parked. Count, mote and stillness are three tells; any one is
  enough.
- **The answer beat** (third panel). When the enchantment heals, the lamp
  flares and a bloom opens on the wearer's own chest, sized by the heal: 4
  units and a unit per 18 health (17 is 5, 29 is 5.6, 41 is 6.3, 102 is
  9.7), the motes of a settle, 0.6 s. No pour and no pool: nothing came
  from the sky. The judgement beat beside it is the statuses board's flare
  and thin ray on an offender, for contrast.
- **The places** (fourth panel). The heart side for the lamps; both
  shoulders for the hands; the cradle under the front third of the feet
  ellipse; the hand lamp and the covenant ring on the weapon hand; the
  shawl, from board A, over the shoulders. Nothing past r+6, no Smiting
  place reused.

## The thirteen

Numbers are the catalog's at the study's attribute; times are the
captions'.

1. **Healing Breeze**. +8 regeneration for 15 s. The plain hand glow,
   then the breath: four motes rising along the skin, no lamp, no bloom,
   no pool. The end is the last motes leaving no higher than the shoulder.
2. **Mending**. +3 maintained, and a pip off the Monk. Two motes at a time
   and the renderer's upkeep mote on the brass ring. Under a Healing
   Breeze the wearer shows six motes; the upkeep mote is the only sign two
   are worn. Dropped, the upkeep mote goes first.
3. **Vigorous Spirit**. Heals 17 whenever the wearer attacks or casts.
   The spark: a four-point lamp at the heart side. Every swing and every
   spell answers with a 5-unit bloom and three motes. On a warrior at game
   zoom it reads as a pulse every 1.3 s, never as a Monk's cast.
4. **Patient Spirit**. After 2 s the wearer is healed for 102. An empty
   ring lights at the heart side and fills from the bottom over the 2 s;
   full, it bursts into a 10-unit bloom with the pool and the settle, the
   biggest answer on the board and the only one with a pool. Stripped at
   1 s, the half-full ring goes out and nothing comes.
5. **Live Vicariously**. The Monk gains 14 whenever the wearer hits,
   maintained. A soft lamp on the wearer's weapon hand (Strength of
   Honor's disc sits there with an edge; this one has none) and the
   upkeep mote. The wearer hits: a 5-unit bloom opens on the Monk's
   chest. The one answer that lands on the caster, and nothing crosses.
6. **Dwayna's Sorrow**. On the ally and the allies near it for 30 s. The
   tear: a drop at the heart side on each. It does nothing until a
   wearer dies: the tear falls to the ground on the fallen body and a
   7-unit bloom opens on every living party member, wherever they stand, 41. Sorrow pays out once.
7. **Healer's Covenant** (elite). On the Monk: a thin soft ring round the
   weapon hand where the cast glow forms, and the upkeep mote. Every
   Healing Prayers cast forms its glow inside the ring, so every cast
   shows the covenant; the heals' 20% less is the ladder's narrower pour,
   visible above 70.
8. **Spotless Mind**. One hex off every 5 s for 12 s. Words of Comfort's
   shawl with a white point at the brow. Every 5 s the brand lifts out of
   its slot and shatters, as under Smite Hex, and the shawl brightens for
   the lift; the end is the shawl dimming. On a clean ally the shawl shows
   and nothing happens.
9. **Spotless Soul**. One condition off every 3 s for 12 s. The same
   shawl, the white point at the heart instead of the brow; the smudge
   lifts and burns off as under Smite Condition. Four lifts in 12 s.
10. **Healing Hands** (elite). Healed 29 whenever a foe damages the
    wearer, 10 s. Two soft lamps on both shoulders, the hands laid on;
    no heart-side lamp. Each hit answers with both hands flaring and a
    6-unit bloom. Under a flurry it reads as a body that will not go
    down, never as casting.
11. **Healing Seed**. When a foe damages the wearer, it and all adjacent
    allies are healed for 25, 10 s. The seed: a heart-side lamp with
    three grains round it. The hit answers with the seed flaring and a
    6-unit bloom on the wearer and on every adjacent ally, the motes
    carrying between them. The only answer that spreads.
12. **Restful Breeze**. +10 regeneration for 16 s, ending if the wearer
    attacks or uses a skill. Five motes parked along the skin, not
    rising: the densest regen on the board and the only still one. The
    wearer attacks: the parked motes scatter sideways and fall.
13. **Supportive Spirit**. Healed 41 whenever the wearer takes damage
    while knocked down, 19 s. The cradle: a soft pale arc under the front
    of the feet, holding the body up, no edge. Knocked down and hit, the
    cradle flares under the flat body and a 7-unit bloom opens. Hit while
    standing, the cradle stays dim.

## Apart from each other

Row 16. The spark lamp is soft and white-hearted inside the rim; the
Scourge brand is edged, gold, in the slot outside it. The three regens
are two motes, four motes and five parked. The three hands are Live
Vicariously's soft lamp, Strength of Honor's edged disc with its motes and
Healer's Covenant's open ring on the Monk. The four heart-side lamps at 2x
are the spark, the filling ring, the tear and the seed with its grains.

## Floors

Row 14: heavenly ground `#e8dfc8` is the hard case, white hearts and
blooms carry and the halos and the breath go to the floor's value, so a
lamp reads by its heart. Snow `#7d8a8e` warms the gold. Wet sand
`#878472` is the closest floor to the gold; the hearts and the blooms
carry, the cradle is the first to thin. Training Ground grass `#353926` is
this family's easy case. Row 15: the hall flagstone `#3a3834`, the same as
the grass; a 4v4 at game zoom where a warrior's spark answers a swing, a
Breeze breathes, a Patient ring fills and the Monk wears the covenant,
with a smite ray on a foe for contrast.

## Reduced motion

Still frames: the breath parked (Restful's frame for every regen), the
lamp at full, the answer as its bloom frame with the flare held and the
motes standing. Nothing rises, nothing leaves.

## For the renderer

- The thirteen are `onBody`, keyed on the enchantment's status id: the
  lamp, the hands, the cradle, the hand lamp, the covenant ring, the shawl
  and the breath. An `OnBodyFrame` is a body and a status (id, start, end,
  clock): the breath's count is per id, Patient Spirit's ring fills from
  `startedAt` to `endsAt`, and nothing worn reads a hit, a swing or a
  knockdown, because the frame has none of them.
- An answer is an `impact` keyed on the enchantment's own skill id. Every
  trigger and pulse goes out as a combat message with `cause: "skill"`,
  the enchantment's id and the Monk as its caster, even when the wearer is
  the one healed (`#logFired` in `simulation.ts`): `caster` on the frame
  is the Monk's hand and nothing is drawn from it. The flare of the lamp,
  the hands or the cradle is the impact's, painted at the mark's place on
  the hit body for the 0.6 s; the worn mark itself does not change. The
  bloom's size is board A's `healedFor`, or the catalog number per id
  until that field exists.
- The cast shares the key. The Monk's cast message (`skill-used` plus the
  `status-applied` on the ally) goes out under the same skill id, and
  `signatureStrikeOf` (`combat-feedback.ts`) turns it into a hit with
  `marked` set, since `onBodyOf` finds the fresh status. That hit draws
  nothing from the impact: the cast is the `CastArt` and the mark forming
  is the `onBody`'s first frames. An answer is a hit with `healed > 0`
  (or `removed > 0` for the Spotless pair), as #5364's smiting judgement
  reads `judged()`; a hit that is only marked paints no flare, bloom or
  cradle.
- An answer that applied nothing sends nothing. A heal on a wearer at full
  health adds no event (`applyHeal` returns before it heals), and a trigger
  whose events are empty is dropped before it reaches the log
  (`triggers.ts`, the last line of its fire). No message, no impact, no
  flare: the lamp, the hands and the cradle stay as worn. The one trigger
  that still fires on a full wearer is the enchantment's own end, when the
  status is spent, which is the `OnBodyEnd` beat and not an answer.
- Vigorous Spirit, Healing Hands and Supportive Spirit: one hit, the
  wearer. Healing Seed: one hit per ally reached; a bloom on each and the
  motes from the frame's `at` to the other hits. `at` is the first hit's
  feet, which is the wearer only when the wearer was healed: a wearer at
  full health sends no heal event and is no hit, so `at` is an adjacent
  ally and the motes run from that ally's bloom to the others, with no
  bloom on the wearer. Accepted: an `OnBodyFrame` has no hits, so the
  worn cradle cannot know Seed fired and does not flare; with a
  full-health wearer only the allies bloom, and the motes running between
  them still say who shared the heal. Dwayna's Sorrow: a hit per living
  party member (radius `Infinity`, `party`), on screen or not; the fallen wearer
  takes no heal and is not a
  hit, so the tear's fall is the enchantment's `OnBodyEnd` on that body,
  which plays as the status leaves. Patient Spirit's burst is the
  `expires` trigger's impact over its `OnBodyEnd`; stripped early there is
  no heal, no impact, and the end beat alone plays.
- Live Vicariously's hit is the Monk, and the wearer who hit is not in the
  frame: the answer is the Monk's bloom, nothing crosses from the wearer
  and the hand lamp does not flare (row 5 draws it so).
- Spotless Mind and Spotless Soul pulse every 3 and 5 s whether or not
  there is anything to remove: `#pulseStatuses` (`simulation.ts`) calls
  `#logFired` unconditionally, so the message goes out holding a
  `status-removed` event, or holding nothing. Either way
  `signatureStrikeOf` gives it no hit, so the impact is dropped before it
  paints; nothing may key on the message existing, only on a hit. The lift and the shawl's brightening need one
  render-only field, `ImpactHit.removed`: a count of the body's
  `status-removed` events, from the message, no wire change. Without it,
  the shawl is the whole look and the brand simply goes, which is the
  status row's own doing either way.
- Restful Breeze's scatter and Mending's drop are `OnBodyEnd`: the status
  leaves the snapshot and the end beat plays from the last worn frame.
  Healer's Covenant's narrower pour is board A's ladder reading a smaller
  `healedFor`; the covenant reads nothing.
- The upkeep mote on the brass ring and the regeneration pips are the
  renderer's today and are drawn as such; no art here replaces them.
- Everything worn is `paintOver` inside r+6; the cradle and Patient
  Spirit's pool are the `paintUnder` and `paintGround` exceptions. Bounds:
  the body's radius plus 6 u, and the motes' rise to the shoulder.

## Out of scope

Board C of this slice (the party heals, the ground areas, the signets and
the resurrections), Protection and Divine Favor, the renderer's brass
ring, upkeep mote and health bar, the regeneration pips themselves,
mechanics and sound.
