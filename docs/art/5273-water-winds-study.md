# Wind Prayers, board H: the winds (#5988)

WIP: facts checked at `7e6f897840` and the direction. Nothing is drawn yet.

## Facts checked in the code

- 23 top-level `dervish.wind-prayers` skills, as the card says.
- **Four** of the thirteen move her faster, not five: Harrier's Haste,
  Featherfoot Grace, Whirling Charge, Enchanted Haste.
- The speed art today also includes Armor of Mist's five wisps
  (`water-statuses.ts:492`), beside Windborne Speed's five ankle ribbons
  (`air-statuses.ts:95`). Stance streaks: three straight lines from r+4.25,
  1.2 r long, at 0 and ±0.45 r (`body-rings.ts:232`), none in reduced motion.
- **Whirling Charge ends with `status-expired`, not `status-removed`**
  (`countHit`, `weapon-attack.ts:940`), in the swing's own message. A plain
  swing gives `endedBySwing`, an attack skill gives `spentBy` = that skill:
  test both, as `spentByAttack` does (`steel-commands.ts:193`).
- **Its 42 cold is a message of its own** under `dervish.whirling-charge`,
  with no area and without the struck foe among its hits. A ring round the
  struck foe has no centre: draw on each splashed foe only.
- Guiding Hands' last attack: `spendUnblockableAttack`
  (`weapon-attack.ts:1196`). Still to check: that its end is a
  `status-expired` in the attack's message.
- Harrier's Grasp's last Cripple pushes `status-expired` into its own rider
  message (`applyRiders`, `weapon-attack.ts:1044`): `spentBy` is its own id.
- **Zealous Vow's Energy is a message of its own, on the caster**: the
  frame's `energy` (impact opt-in `energyOnly`), never a hit's `energyGained`,
  which leaves the caster out. `OnBodyFrame.firedAt` stands for it too, so
  the worn mark can pulse with no impact art.
- A block on her: `OnBodyFrame.guardBeat`, 250 ms.
- Vow of Piety: `#renew("bearer-enchantment-ends")` (`status.ts:3383`), not on
  its own end. `renewedAt` needs a jump of 1 s or more, and a recast while
  worn jumps it too.
- Cast against end under one id: `casterApplied` holds the own id at the cast
  only. An end with no events sends no message (`triggers.ts:677`).
- Enchanted Haste's cure: `casterRemoved` with no hit, `casterRemovedOnly`.
- A spend by a B scythe is a `status-removed`: `spentBy` stays null. Board C
  names the render-side field `releasedBy`; H reuses it.

## Direction

- **The collar**: the one shared mark, a band of rime-edged mist on the
  shoulders, north arc 0.56 to 0.94 TAU, about 0.80 r. One however many are
  worn. The south hem is board C's.
- **The tail**, the speed cue: one broad tapering curved lick of mist off the
  back of the body, under it, with a teal edge and rime flecks at its end.
  One tail, not Steel's three straight, Air's five at the ankles or Mist's
  five wisps. Same length at 25 % and 33 %. Reduced motion: a short still
  tail. Going south it passes under the bars, as the stance streaks do.
- **Signs**, each in its own place inside the rim:
  - Harrier's Haste: one talon at the front.
  - Harrier's Grasp: two talons at ±0.5 rad.
  - Grenth's Grasp: dark (`deep`) fingers at ±1 rad.
  - Featherfoot Grace: heel plumes at the flanks.
  - Whirling Charge: ice shards in the tail.
  - Enchanted Haste: none, the plain collar and tail.
  - Onslaught: gusts on the flanks swept toward the facing.
  - Guiding Hands: a rime line on the blade (`wantsTip`).
  - Zealous Vow: a hollow drop on the chest that fills on `firedAt`.
  - Vow of Piety: a second, wider fold under the collar; a white run along it
    on `renewedAt`.
  - Attacker's Insight: a thin lens at the brow, lit on `guardBeat`.
  - Lyssa's Haste: three dashes turning at 0.5 r.
  - Signet of Mystic Speed: no collar (not an enchantment), a rime coin on
    the west flank.
- **Counts**: a mark stays whole until its end.
- **Ends**: the collar unwinds downwind and thins, 300 ms. As on board C, a
  closed ring is a cast (Lyssa's, 40 u) and straight lines are an end: one
  ribbon to each foe struck. Weakness lands as limp wisps at the shoulders,
  an interrupt as frost at the hands beside the renderer's cue.
- **Hunt answers**: Harrier's Haste a talon rake, Harrier's Grasp two talons
  at the heels, Grenth's three dark fingers at the feet and a mote from her
  per `casterRemoved`. The swing itself stays board A's.

## Still to do

Check board E's worn places on its branch, and `transfer-conditions`' events
(`effects.ts:2583`). Then `water-wind-vocab.mjs`, the script and png (use
board C's script on `bot/developer@2/issue-5982` as the template), and this
doc under the card's headings.
