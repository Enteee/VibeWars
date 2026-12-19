# Strength, the signets, shouts and skills: signature study (Warrior slice, board C)

Part of #5273. Board C of the Warrior's Strength line, and the last of
it: Dolyak Signet, Endure Pain, Rage of the Ntouka, Signet of Strength,
"You Will Die!", "I Will Survive!", Signet of Stamina, Lion's Comfort,
Warrior's Cunning, "I Will Avenge You!", Flourish and "I Meant to Do
That!". It stacks on board A
([`5273-steel-blows-study.md`](5273-steel-blows-study.md), the blows) and
board B ([`5273-steel-stances-study.md`](5273-steel-stances-study.md), the
stances) and adds the four grammars the later Warrior boards inherit:
the worn steel, the charge, the bark and the breath. The board is
[`5273-steel-signets-study.png`](5273-steel-signets-study.png), drawn by
`scripts/assets/5273-steel-signets-study.mjs` from
`scripts/assets/steel-signet-vocab.mjs`, which chains on board B's
`steel-stance-vocab.mjs` and board A's `steel-study-vocab.mjs`; the doc
is the reasoning and the renderer notes.

The family's job: the four timed self-buffs read as Strength's worn
steel, quieter than a stance and apart from it, since a stance can be
worn on top of each; the two endless signets read as a charge held in
the weapon that breaks on the attack that spends it; the four shouts read as
steel voiced, a hard edge on the renderer's cool shout ring and never a
second ring; Lion's Comfort and Flourish read as a breath taken, one heal
and one reload. Every look sits on top of what the renderer already
draws: the shout ring and chevron (`shout-marks.ts`), the lock layer's
signet marks on the skill bar (`skill-locks.ts`), the stance band
(`body-rings.ts`), the cast bar and glow, the knockdown pose, the health
bar and the floats. None of those is repainted.

## Family language

Four grammars, each in a place no earlier Steel board uses (row 0).

**The worn steel** is a mark on the body's own rim. A buff that is not a
stance has no band: `body-rings.ts` draws the band for `stance` and the
brass for `enchantment` only, and none of this board's statuses is
either (they are `skill-effect` or `shout`). So the worn steel sits
inside the body's edge, r-4.5..r-0.5, under where a band would be, and a
stance's band can be worn outside it without touching. Board B's places
carry over: the back of the rim is the guard, the front is the swing.

- The **yoke** is the guard: a steel arc on the back of the rim, where
  the body does not face. Dolyak's is the heavy yoke, iron-filled with a
  steel rim and two pegs down to the floor behind the body, rooted.
  Endure Pain's is steel, wider, lit along its outer edge: the extra body
  carried.
- The **sliver** is the swing: a short steel sliver on the rim's front,
  0.2 rad off the facing to the shield side, clear of the weapon hand.
  Warrior's Cunning
  wears it plain; Rage of the Ntouka's carries the elite's gold hairline
  and three iron teeth trailing it round the rim.
- The **stitches** (I Will Survive) and the **pennant** (I Will Avenge
  You) are the shouts' worn marks, both at the back: stitches across the
  rim, one per condition; a steel strip on a pole standing screen-up off
  the rim, streaming out away from the body, one size.
- **The rim moves with the facing, the top does not.** The yoke, the
  stitches and the pennant sit opposite the facing and the sliver just
  off it; a body facing the camera has its back at the rim's top, a body
  facing screen-up its front, and the top is Arcane's. So every rim mark,
  back or front, slides round the rim the nearer way until its whole
  width clears a sector 0.5 rad each side of screen-up: a south-facer
  carries its yoke and pennant to the side, screen-right; a north-facer
  wears its slivers on the shield shoulder, screen-left, their teeth
  trailing down. The pennant's pole rises 12 u but never tops r+5 over
  the centre, so it stays under the bar at r+8 whichever way the body
  faces; its root never sits below the shoulder, and from the shoulder
  the pole leans out, so a north-facer's pennant stands off the
  screen-right shoulder instead of crossing the body.

**The charge** is a signet held in the weapon: a spark-white bead in an
iron collar on the blade, as `weapon()` poses it. At the tip it is the
attacks (Signet of Strength, +5 on each); at the hilt it is the body
(Signet of Stamina, the health). A signet with a cast bar forms it over
the cast (the **gather**, a steel ring tightening onto the blade over
`CastFrame.beat`), and the attack that spends it throws it off the blade
with board B's spark (the **break**, 250 ms). Both charges fit one
blade, 10.5 u apart at 2.6x.

**The bark** is Steel's shout. The renderer's shout is one cool 2 px ring
leaving the body's edge over 0.3 s (`shout-marks.ts`), the same for
every profession. Steel's bark is a hard iron-outlined steel arc riding
that ring's front, lit on its leading edge, leaving with it: toward the
foe the shout named (You Will Die), or along the facing. It never adds a
ring and never changes the renderer's. From the floor (I Meant to Do
That), the bark stands up off the ground as a wedge on the ring's front
instead. On a named foe, the **sight**: a steel V pointing down between
the foe's body and its bar, the shout's chevron turned on an enemy.

**The breath** is a cast skill's impact at the caster. Lion's Comfort's
steel is drawn in to the chest from the shield side, the one place on the
body the blows have not used, over the renderer's green float. Flourish's
edge is re-lit along the blade, hilt to tip, a bright run with a spark at
its head, with board A's glint at the hand when Energy came of it.

What the family does not do: it draws nothing from an amount. Armor,
maximum Health, the +5, the regeneration and the Energy are the
catalog's; the frame carries none of them and the looks key on
`startedAt`/`endsAt`, `moving`, `facing`, `worn`, `spentBy`,
`endedBySwing`, the hits and `energy` only. The rim's top and the band's
top stay free, in screen space: they are Arcane's, and the rim marks
slide off them (Family language).

## The twelve

Rows 1 to 12, each the cast or the shout, worn, the payoff or the end,
and the other case. Costs, times and durations are the catalog's at rank
12 (`catalog/warrior.ts`, `statuses/warrior.ts`).

1. **Dolyak Signet** (signet, 20 s): 17.6 s, +34 armor, no knockdown,
   75% slower. The heavy yoke with its pegs; on the move (`moving`, at
   0.25 speed) the pegs trail the walk. No streaks: those are the band's.
   The knockdown it stops sends no event, so no beat marks it.
2. **Endure Pain** (5e, 30 s): 15.8 s, +258 maximum Health. The wide
   steel yoke, lit on its outer edge. The bar widens on its own; the end
   is a 300 ms fade.
3. **Rage of the Ntouka** (elite, 5e, 15 s): 5.8 strikes of adrenaline,
   then 8 s of +3 s recharge on each adrenal skill used. The gold sliver
   with three iron teeth. Its per-use beat, the **flick**, is a grey pane
   the lock layer's size at the hand, open and shut in 200 ms, from the
   `recharge-lengthened` trigger. The adrenaline is unseen.
4. **Signet of Strength** (signet, 1 s, 45 s): the next 13 attacks deal
   +5. The gather at the tip over the cast, the charge at the tip worn,
   the break on the thirteenth attack, hit, miss or block (`spentBy` or
   `endedBySwing`). It holds one state: the count is not on the wire. A
   blocked thirteenth plays the break beside the renderer's guard flare:
   the bead leaves the blade as the flare stands on the shield.
5. **"You Will Die!"** (5e, 15 s): adrenaline if the foe is under 90%.
   The bark toward the foe, the sight on it for 1 s, no worn mark. The
   same mark whether the foe is under 90% or not (open point 1).
6. **"I Will Survive!"** (5e, 30 s): 9.8 s of +3 regeneration per
   condition. The bark in front; the stitches on the back of the rim,
   one per condition in `worn`, up to four; with none, a single bare
   thread.
7. **Signet of Stamina** (signet, 0.25 s, 20 s): +250 maximum Health
   until you hit. The gather at the hilt, a quarter the length; the
   charge at the hilt worn; the break on any hit, a plain swing's through
   `endedBySwing`.
8. **Lion's Comfort** (4 adrenaline, 1 s, 1 s): heal 98, adrenaline,
   signets disabled 12 s. The renderer's cast bar, then the breath at the
   impact, under the green float. The lock goes to the lock layer; a
   charge already held stays on the blade.
9. **Warrior's Cunning** (10e, 60 s): 9.8 s of unblockable melee. The
   plain sliver. There is no event for "not blocked": the hit is an
   ordinary hit, the block flare does not play, and the sliver is the
   only tell.
10. **"I Will Avenge You!"** (5e, 45 s): 10 s per dead ally of +6
    regeneration and 25% faster attacks. The bark, and a steel thread to
    each dead ally within compass range with the ring; the pennant worn,
    one size however many fell. With no dead ally the status is not
    applied and only the ring and the bark play.
11. **Flourish** (elite, 5e, 1 s, 8 s): attack skills recharged, 6
    Energy each. The reload begins during the cast and reaches the tip at
    the impact; with `energy` set, board A's glint follows at the hand
    under the blue float. With nothing recharging, the run alone.
12. **"I Meant to Do That!"** (5e, 8 s, usable while down): adrenaline
    if knocked down. From the floor, the bark stands up as a wedge on the
    ring's front (`casterDown`); standing, the plain bark. No worn mark,
    and the knockdown pose goes on as the renderer's.

## Reads apart

At 1 px/unit (row 14, first panel): the yoke at the back of the rim, the
sliver at the front with a bark leaving on the ring, the charge out on
the blade, and Endure Pain under a Mesmer's charm at the band's top.
Rim, blade and ring are three places, none of them the band's, so a
worn buff, a held signet and a shout read as three kinds before the
skill is read. Within the rim, the back is the guard and the front the
swing, as on board B; iron (Dolyak) against steel (Endure Pain) and gold
(Rage) against plain (Cunning) tell the pairs apart at 2x and above. At
1 px/unit the rim is 4 px and the pair within a place reads by the pegs
and the teeth, not by colour; that is accepted, as it was for board B's
teeth.

## The stack

Row 14, second panel, 1.8x, left body: all four buffs, both signets,
Frenzy's teeth on the band, the brass ring and the hex halo. Dolyak's iron
yoke sits over Endure Pain's wider steel one, and Rage's gold and teeth
over Cunning's sliver: the pairs share a place by design, since a body
wearing both still reads "guarded" at the back and "swinging" at the
front, and the heavier of each pair is on top. The charges are off the
body on the blade. The band, the brass and the bar are untouched; nothing
of ours reaches r+8 except the pegs' feet (r+4.2) and the pennant's tip
(r+5 at most, under the bar). The middle body faces the camera: its back
marks slide screen-right, off a Mesmer's charm at the top. The right body
faces screen-up: its slivers slide to the screen-left shoulder, teeth
trailing down, its stitches stay below, and its pennant climbs to the
screen-right shoulder with the pole leaning out, off the body. Row 1's
last panel is the stack the card asked for: Dolyak's yoke inside Flail's
band and drag, two metals at two radii, both saying "slow".

## Floors

Row 13: the kit (Dolyak's yoke, Rage's sliver, the charge at the tip, the
bark on the ring) on heavenly ground, wet sand, Training Ground grass and
the hall. The rim marks sit on the body, not the floor, so the floor
costs them little; the only marks on the ground are the pegs' feet and
the bark, and both carry the iron outline with a steel core or rim that
the dark-decals rule asks for. The charge's spark is the brightest point
on every panel, as it should be. The shout ring is the renderer's and
fades on pale stone as it always has.

## Reduced motion

Row 14, last panel. The worn marks and the charge are stills already.
The setting ring and the gather are cut; the break is one frame of the
spark off the blade, held 300 ms; the bark is drawn once at the ring's
mid-age on a ring the renderer already holds still; the flick, the
threads and the breath are one frame each, held 300 ms. The reload is
one frame at the tip, with the glint when `energy` is set.

## Slices

The twelve split in two, along the grammar they need:

- **C1, the worn steel and the charges** (6): Dolyak Signet, Endure
  Pain, Rage of the Ntouka, Signet of Strength, Signet of Stamina,
  Warrior's Cunning. It adds the gather and the break, reads `spentBy`
  and board B's `endedBySwing`, and names the flick as the one render-only
  event reader; the flick is the first thing to cut if C1 runs long.
- **C2, the shouts and the breath** (6): "You Will Die!", "I Will
  Survive!", "I Will Avenge You!", "I Meant to Do That!", Lion's
  Comfort, Flourish. It adds the bark and the sight on top of
  `shout-marks.ts`, and the two render-only snapshot reads, `casterDown`
  and the dead allies. The Tactics shouts (board L) and the no-attribute
  shouts (board M) inherit the bark from C2, so C2 ships before L.

## For the renderer

Checked against `origin/main` `packages/game-core/src/skills/statuses/warrior.ts`,
`effects.ts` and `simulation.ts`, `packages/game-session/src/wire.ts`,
`apps/web/src/render/combat-feedback.ts`, `skill-signatures.ts`,
`shout-marks.ts`, `skill-locks.ts` and `signatures/warrior.ts` on
2026-12-19.

- **The six worn looks are `onBody` for their own status**, keyed on
  `statusId`: `dolyak-signet`, `endure-pain`, `rage-of-the-ntouka`,
  `signet-of-strength`, `signet-of-stamina`, `warriors-cunning`,
  `i-will-survive`, `i-will-avenge-you`. A status goes out as id and
  times only (`wire.ts:794`): `startedAt`/`endsAt` for the timed ones,
  `endsAt: null` for the two signets (`wire.ts:173-176`). The yoke and
  the pennant take the facing from `OnBodyFrame.facing`, the pegs' trail
  from `moving`.
- **The setting beat** of a 0 s skill (Dolyak, Endure Pain, Rage,
  Cunning) is the status's first `onBody` frame, 150 ms from
  `startedAt`, as board B's taking ring is. No new event.
- **The gather** is `CastFrame.beat` on the caster for Signet of
  Strength (1 s), Signet of Stamina (0.25 s), Lion's Comfort and Flourish
  (1 s), under the renderer's cast glow. Lion's Comfort's cast draws
  nothing of ours; Flourish's draws the reload's first part.
- **The break** keys on the status's end with a cause: `spentBy` for an
  attack skill's use, and `endedBySwing` (#5485, `skill-signatures.ts`:
  whether a swing or arrow ended this status, from its `status-expired`
  in that swing's `cause: "weapon"` message) for a plain swing. Signet of
  Strength ends on its thirteenth attack, hit, miss or block
  (`endsAfterAttackCount: 13`; `spendAttack` in `status.ts` counts all
  three, at the attack), so a missed or blocked thirteenth still sets
  `endedBySwing`: the swing's message carries the `status-expired` with
  no `attack-hit`. Signet of Stamina ends on the first hit
  (`endsWhenBearerHits`). The count of attacks left (`attacksMadeLeft`)
  is not on the wire and the look does not need it: the charge is one
  state until its break.
- **The bark** is the shout's `skill-used` on the caster, the same frame
  `shout-marks.ts` starts its ring from, and it is drawn on top of that
  ring with the ring's own age (0..0.3 s) and radius, so it rides it
  frame for frame. For You Will Die the direction is the target
  (`wire.ts:479`, `combat-feedback.ts:308`); for the other three it is
  the caster's facing. The sight is the hit on the target (with
  `emptyTarget`, the foe arrives as a hit marked `targeted`,
  `skill-signatures.ts:340, 421`), 1 s over the foe between its body and
  its bar. Neither touches the renderer's chevron over helped allies.
- **The breath** is the `healed` impact at the caster (`onCaster`,
  `combat-feedback.ts:364`; `skill-signatures.ts:299`), 300 ms. The
  reload's second half is Flourish's impact at the caster;
  `ImpactFrame.energy` (`skill-signatures.ts:360`) is set only when an
  attack skill was recharging, since `gainEnergy` pushes no event for 0
  (`effects.ts:790`), and `recharge-others` itself sends nothing
  (`effects.ts:3215`). The glint follows only with `energy`.
- **The flick** (Rage of the Ntouka's per-use beat) is a render-only
  reader of the `recharge-lengthened` trigger that `wireEvent` already
  keeps (`wire.ts:404`), logged under the skill (`effects.ts:3191`), the
  way `skill-locks.ts` reads `skill-disabled`. It comes with no hit and
  no `skill-used`, so it is a new small reader, not a new field. Cut it
  if the slice is full (open point 3).
- **Two render-only snapshot reads**, both as `enchantments` and
  `castCorpses` are read today: `ImpactFrame.casterDown`, true when the
  caster's `knockdownRemaining > 0` in the snapshot (`wire.ts:836`) at
  the shout, picks the rise wedge for I Meant to Do That; and the dead
  allies within compass range (`dead`, `team`, position) give I Will
  Avenge You's threads their ends. Knockdown lasts 2 s or more and a
  corpse stays, so neither read is a timing heuristic.
- **The lock layer** keeps Lion's Comfort's 12 s signet lock
  (`skill-disabled`, `combat-feedback.ts:520`, `skill-locks.ts`), and
  the board draws nothing on the body for it. A charge already held stays
  on the blade: the skills are disabled, not the statuses.
- **Cut beats**, all for data the client lacks and none worth a wire
  change on this card: every adrenaline gain (Rage, You Will Die, Lion's
  Comfort, I Meant to Do That; `adrenaline-gained` is dropped at
  `wire.ts:481` and the snapshot has no adrenaline, `wire.ts:796-842`);
  Dolyak's stopped knockdown (a prevented knockdown returns with no
  event, `effects.ts:2825-2830`); Signet of Strength's countdown; You
  Will Die's 90% condition (the gain it gates is unseen, and a snapshot
  read near 90% can disagree with the server's tick); Warrior's
  Cunning's "would have been blocked" (no event exists for a block that
  did not happen). Nothing on this board asks for a server-derived field.
- **The health bar** widens for Endure Pain's and Signet of Stamina's
  maximum on its own; no look reads `maxHealth`, and the maximum falling
  at the end is the bar's and the float's, not ours.
- **Stack rules**: the worn marks stay inside r-0.5 (the pegs to r+4.2
  below the body, the pennant to r+5 at most, both under the bar), so the
  band at r+0.5..r+2, the brass at r+3.4, the bar at r+8 and the hex
  halo stay clear. The rim marks, back and front, slide off the top sector
  (0.5 rad each side of screen-up), so a body facing the camera or
  screen-up keeps its badge and Arcane's charms clear; the stack panel
  shows both. The pairs that share a place (the two yokes, the
  two slivers) are drawn heavier on top: Dolyak over Endure Pain, Rage
  over Cunning, in definition order.
- Reduced motion: as the section above; every motion beat is one frame
  held 300 ms, and the stills are unchanged.

## Out of scope

Strength boards A (the blows, #5441) and B (the stances, #5448); the
other Warrior lines, Axe, Hammer, Swordsmanship, Tactics and no
attribute (the plan is on #5493); the renderer's shout ring and chevron,
lock layer, band, streaks, cast bar, knockdown pose, health bar and
floats themselves; sound and mechanics.
