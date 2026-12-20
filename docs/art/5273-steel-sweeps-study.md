# Axe Mastery, the crits, pierces and sweeps: signature study (Warrior slice, board E)

Part of #5273. Board E closes the Warrior's Axe Mastery line with its
ten remaining axe skills: Furious Axe, Keen Chop, Critical Chop,
Penetrating Blow, Penetrating Chop, Disrupting Chop, Whirling Axe,
Cleave, Cyclone Axe and Triple Chop. It is chained on board D (the
wound chain,
[`5273-steel-bleeds-study.md`](5273-steel-bleeds-study.md)), which
sits on the Strength boards A (the blows,
[`5273-steel-blows-study.md`](5273-steel-blows-study.md)), B (the
stances, [`5273-steel-stances-study.md`](5273-steel-stances-study.md))
and C (the signets and shouts,
[`5273-steel-signets-study.md`](5273-steel-signets-study.md)), and
keeps their format. The board is
[`5273-steel-sweeps-study.png`](5273-steel-sweeps-study.png), drawn by
`scripts/assets/5273-steel-sweeps-study.mjs` from
`scripts/assets/steel-sweep-vocab.mjs`, which builds on D's
`steel-axe-vocab.mjs` and A's `steel-study-vocab.mjs`. This doc holds
the reasoning and the renderer notes.

The family's job here: D's chop, wedge and stamp stay as they are, and
two grammars no earlier board has are added on top. **The crit chop**
is the chop landing true, one pale flash at the wedge keyed on the hit's
`critical`, the general axe crit mark D left to this board. **The
sweep** is one swing that finds several bodies, drawn from the struck
hits and never from an area radius. Between them sit the pierce (the
wedge driven deeper), the axe interrupt (the chop that breaks a cast,
apart from D's wrench in a wound) and the stance breaker (the foe's
pale ring knocked off in pieces). Every look sits on top of what the
renderer already draws for a melee attack, and none of it is
repainted:

- the axe's weapon pose (`weapon-pose.ts`);
- the gold star on every struck body of an attack skill
  (`body-impacts.ts`);
- the crit tint and slide (`combat-feedback.ts`);
- the area flash under Cyclone Axe and Triple Chop: a disc at the
  area's centre and radius in the caster's side's colour, 0.4 s
  (`combat-feedback.ts`, `arena-scene.ts`);
- the condition cues: the Deep Wound stain, the Bleeding drop, the
  Weakness dull weapon and the Crippled dust (`body-conditions.ts`);
- the stance's own end fade (board B) and the Warrior's worn stance
  ring;
- the lock layer over a foe with a disabled skill;
- the floats, "Blocked" and "Interrupted" included.

**Slices.** The ten split in two, in board order. Slice 1 is rows 1 to
6: the single-target chops (Furious Axe, Keen Chop, Critical Chop,
Penetrating Blow, Penetrating Chop, Disrupting Chop). Slice 2 is rows 7
to 10: the breaker and the sweeps (Whirling Axe, Cleave, Cyclone Axe,
Triple Chop). Slice 1 lands the crit mark, the drive and the axe
interrupt. Slice 2 needs the ring pieces, the carry, the whirl and the
fan, and the per-hit loop a sweep is drawn from.

## Family language

Board A's colours and D's four stand. E adds no hex of its own: every
new shape is drawn in colours the two boards already own.

| Role      | Hex       | Where                                                          |
| --------- | --------- | -------------------------------------------------------------- |
| flash     | `#fffbe8` | D's crit flash, now the crit mark at the wedge's tip           |
| iron dark | `#262a31` | the drive, the wedge's darker second body                      |
| spark     | `#fff6d6` | board A's interrupt spark at the foe's hand, the axe interrupt |
| stance    | `#dfe7f1` | the renderer's pale ring, whose pieces the breaker throws      |
| steel     | `#c4ccd6` | the carry, the whirl and the fan, in the chop's own weights    |

Five shapes, over D's three:

- **The crit mark.** D's `#fffbe8` six-point flash, the one Decapitate
  draws at its neck line, moved to the wedge's tip on the chop's line
  and given a four-point lit core: a six-point star of radius 6.5 u on
  an iron star of 8, the core 2.8, set 3 u past the wedge's tip along
  the chop, at weight 1; no line.
  Keyed on `hit.critical`, one per critted body, so a sweep may carry
  it on one wedge and not the next. It is drawn under the renderer's
  own crit tint and slide, which stay the renderer's. Apart from
  Decapitate: the same flash, but Decapitate's sits at the neck on a
  level gold-lit cut, over an opener; the crit mark sits lower, at the
  wedge, alone, and carries no line.
- **The drive.** The pierce: a second, longer dark wedge from the same
  base as D's wedge, 16 u long (from 4 u behind the rim point to 12 u
  past it) and 5.6 u wide at the base, run past the body's centre, its
  upper face lit the whole way, and the rim parted either side of the
  base by two short lit ticks. No haft, so it is
  never D's lodged head. Drawn from the skill id, never from an amount:
  no event carries armor penetration.
- **The axe interrupt.** Board A's six-point spark at the foe's hand,
  the family's interrupt tell (D's wrench ends in the same spark),
  radius 5.5 u on an iron star of 6.5 with a 2.4 core, and two iron
  shards of 3.2 u falling from the hand, 6 and 11 u below it, what the
  foe held. No lodged
  head, no lever, no crossed blades. Keyed on `interrupted`.
- **The breaker.** The foe's pale ring in pieces: three arcs of the
  ring at its radius (r+5) and weight, thrown off along the chop on the
  far side, each a little further and fainter. The rest of the ring is
  the renderer's own fade, not drawn here. Keyed on `removedIds`
  holding a stance. The clamp: the throw keeps at most 0.15 of upward
  component, so a chop aimed up the screen skids the pieces sideways
  along the ring instead of over the foe's bar (row 13).
- **The sweep**, three ways, each from the hits and never from a
  radius:
  - **the carry** (Cleave): the chop lands on the target, then a
    lower, thinner arc (2 u to the chop's 3.2) runs on from the
    target's chest to each splashed foe, bowed 5 u off the chord,
    ending in a wedge at 0.75 over the renderer's star; one per
    `targeted: false` hit. The clamp: when the splashed foe stands
    behind the target, the bow widens until the curve clears the
    target's disc and its bar line, and the carry reads as the blade
    going round the target (row 13);
  - **the whirl** (Cyclone Axe): one flat arc at chest height round the
    Warrior, an ellipse at 0.45 whose top is 3 u above the Warrior's
    centre plus 0.45 of its reach to the struck chests, from behind
    the first struck foe through the last, hooked at its end, with a
    wedge at 0.9 on each body it passes. The half behind the Warrior
    is drawn under the body, the rest over it, so it reads 2.5D. The
    clamp: the height is capped at r+2, so with the stroke the arc
    tops out at r+7.3, under the Warrior's bar; a foe due north is
    skimmed under, its wedge staying where it bit (row 13);
  - **the fan** (Triple Chop): D's chop from the raised shoulder, its
    angular span opened from the first struck foe to the last, one lit
    arc, one hooked beard, and a wedge on each body (1 on the target,
    0.9 on the rest).

  A sweep that finds only its target is D's chop: the carry has no
  splash to run to, the whirl ends at the one foe it passed, the fan
  closes to the single arc. Cyclone Axe and Triple Chop sit on the
  renderer's area flash, the whirl's round the Warrior and the fan's
  round the target; Cleave has no `area` and gets none, which is the
  first thing that tells the three apart on screen.

The stamp is board A's, unchanged: 1 for a chop, 1.4 for a heavy one,
and on a sweep the heavy stamp goes under the target only.

## The ten

Rows 1 to 10, each the wind-up, the swing, the close-up at 2.4x and the
other case. Costs, times and numbers are the catalog's at rank 12
(`catalog/warrior.ts`). All ten are axe attacks in melee. An attack's
cast hook never draws, so every row is impact-only and the wind-up is
the renderer's axe pose (Critical Chop's 1 s shows only as the cast
bar).

1. **Furious Axe** (5 Energy, 0 s, 6 s): +29; if blocked, 3 strikes of
   adrenaline. The heavy plain chop and the baseline the board reads
   against: D's arc thickened, the wedge at 1.2, the stamp at 1.4, as
   Executioner's Strike on board D. No rider on a hit. Blocked: the
   renderer's word and nothing else. The adrenaline is
   `adrenaline-gained`, dropped on the wire, and `attack-blocked`
   makes no hit, so no impact plays. Cut, no field asked for.
2. **Keen Chop** (3 adrenaline, 0 s): no bonus; if it hits, always a
   critical. The crit chop at weight 1 and the general axe crit mark:
   D's chop and wedge, then the flash at the wedge's tip. The
   catalog's `criticalWhen: "always"` is not read; the mark waits for
   the hit's `critical`, as Keen Arrow's glint does. Missed: no hit, no
   flag, nothing.
3. **Critical Chop** (5 Energy, 1 s, 15 s): +17; on a critical, the foe
   is interrupted. The crit mark at the wedge and the axe interrupt at
   the hand, two tells for two flags: `critical` for the mark,
   `interrupted` for the spark. A crit on an idle foe shows the mark
   alone, as `interrupt-missed` sets no `interrupted`. No crit: the
   plain chop, and the foe's cast runs on. The catalog's `onCritical`
   is never read; the look follows the hit.
4. **Penetrating Blow** (5 adrenaline, 0 s): +22, 20% armor
   penetration. The pierce: D's chop and wedge, then the drive. A crit
   on it lands the mark at the drive's base, the wedge's tip, and the
   drive runs on under it; the renderer's slide moves the body and
   both marks with it.
5. **Penetrating Chop** (5 adrenaline, 0 s): +22, 20% armor
   penetration. The same pierce, identical to row 4 (decision 2). On a
   foe in D's Deep Wound the drive runs over the renderer's stain and
   past it: a wedge with a point, lit, and no haft, so it is not D's
   lodged head, which has its haft out to the Warrior.
6. **Disrupting Chop** (5 adrenaline, 0 s): interrupts; a skill is
   disabled 20 s more. The axe interrupt on a plain chop: the spark at
   the hand and the two shards. Keyed on `interrupted`, not a cash-in:
   no lodged head, no lever, so it is not D's Agonizing Chop. The
   disable is `skill-disabled`, drawn by the renderer's lock layer;
   the 20 s is the catalog's. On an idle foe the chop plays plain.
7. **Whirling Axe** (4 adrenaline, 0 s): unblockable, +17; ends one
   stance on the target. The chop lands and the ring goes: three
   pieces of the pale ring thrown along the chop on the far side.
   Keyed on `removedIds` holding a stance (decision 3); the ring's own
   fade is board B's. No stance on the foe: the plain chop. A miss
   makes no hit, so no impact plays and nothing draws. There is no
   blocked case, and the word never floats.
8. **Cleave** (4 adrenaline, 0 s): +34; up to 2 foes adjacent to the
   target take 34 more. The carry: the heavy chop lands on the target,
   then one carry runs to each `targeted: false` hit. The skill has no
   `area`, so the frame carries none and the renderer draws no flash:
   the one sweep without one. A crit on
   the target marks the target alone: the splash is not a blow,
   nothing blocks or crits it, and its hits carry `critical` false, so
   the carries end plain. Blocked or missed: no hit, no carry.
9. **Cyclone Axe** (5 Energy, 0 s, 4 s): +10 to every foe adjacent to
   you, each its own blow. The whirl round the Warrior, over the
   renderer's flash at the Warrior, centred on `casterFeet` (the
   frame's `caster` is the hand), with `casterBounds` from the hand
   sized to the whirl. Each blow crits on its own: a mark on the
   critted wedge alone, and that body slides. One foe adjacent: the arc
   still turns, ending at that one wedge, and the flash still shows.
   None: no hit, no impact.
10. **Triple Chop** (5 Energy, 0 s, 10 s): +34 to the target and every
    foe adjacent to it, each its own blow. The fan across the target's
    neighbours, over the renderer's flash at the target. Crits per blow: the mark on each critted wedge. A
    target alone: the fan closes to D's chop. Blocked or missed on the
    target: the target makes no hit (its neighbours are their own
    blows), and the fan opens across whichever neighbours did, with no
    heavy stamp; the flash still sits at the target.

## Reads apart

Row 12, at 1 px/unit, and the sweep row's close-ups.

- **The crit mark against Decapitate's line.** The same flash, but
  lower, at the wedge, with no line, over no opener. Decapitate's is at
  the neck on a level gold-lit cut over an opener.
- **The axe interrupt against D's wrench.** A spark and two shards on a
  plain chop, against a lodged haft levered back that ends in the same
  spark.
- **The pierce against D's lodged head.** A pointed, lit wedge past the
  centre with no haft, against a haft out to the Warrior.
- **The breaker against board B's stance end.** Three thrown arcs of
  the ring along the chop, against a plain fade.
- **The three sweeps against each other.** The carry leaves the
  target's wedge and goes on, with no flash under it; the fan is one
  arc across the bodies from the shoulder over a flash at the target,
  and no arc leaves the target; the whirl turns round the Warrior over
  a flash at the Warrior.
- **The Strength blow, D's chop and the crit chop.** Board A's wide
  flat fan past the foe, D's short steep arc into it, and the same arc
  with the flash at the wedge.

The family's place in the set is board A's: Steel is at the chest and
on the floor behind the foe. Within the board, every mark has its own
place: the crit mark at the wedge's tip, the drive's point past the
centre, the spark at the hand, the ring pieces on the far side at r+5,
the sweeps at chest height.

## The stack

Row 12, panel 2: a Triple Chop from a Warrior in a stance (board B's
pale ring on the Warrior) on three foes, over the renderer's flash at
the target. The target and the far foe crit: two marks, two slides.
The target wears D's Deep Wound (the renderer's stain), Bleeding (the
drop), Weakness (the dull weapon) and Crippled (the dust); the third
foe is in a stance. The fan runs across all three, and the renderer's
tint sits on the two critted bodies. Every cue keeps its place: the
stain at the centre under the wedge, the drop and dust at the feet,
the dull weapon in the hand, the ring at r+5 round the stanced foe.
Nothing reaches r+8 over any body; the fan's arc runs between the
bodies at chest height.

Row 13 is the same question asked the hard way: the whirl, the
breaker, the fan and the carry each aimed north, with each body's r+8
drawn as a dashed line. The two clamps (the whirl's height, the
breaker's throw) and the carry's widening bow are what keep them under
it; the fan is under it by its geometry, running at the mean reach
from the shoulder between the target and the foe behind it.

## Floors

Row 11: the kit (a crit chop, a pierce, a whirl on two, a breaker) on
the palest and darkest shipped floors.

- **Heavenly ground `#e8dfc8`** (the risk board, A): pale steel on pale
  stone. The crit flash is the palest mark of all and holds only by
  its iron under-star; the drive's dark wedge and the whirl's iron
  beard anchor.
- **Wet sand `#878472`:** the flash reads as the warm-white thing on a
  cool floor. The ring pieces, pale on grey, hold by their iron
  underline. The drive's lit face carries the pierce; its dark body
  sinks a little, and may.
- **Training Ground grass `#353926`:** every lit line carries (the
  dark-decals rule, #5273 QA). The whirl is the brightest arc on screen
  for its frame, over the renderer's blue flash; the ring pieces read
  as a broken ring because they keep the ring's radius.
- **The hall `#3a3834`**, the darkest floor: the flash and the spark
  are the brightest points on screen, so a crit and an interrupt are
  told at once. The drive's dark wedge reads by its lit face alone,
  which is why that face runs its full length.

## Reduced motion

Row 12, panel 4: one frame held 300 ms, no travel, no fade, as on
boards A and D. The crit chop is arc, wedge and flash; the pierce is
arc, wedge and drive; the fan is one arc and its wedges. The ring
pieces hold where they landed. Nothing shakes, and the renderer's
slide is the renderer's.

## For the renderer

Checked against `origin/main` on 2026-12-20:

- `packages/game-core/src/skills/effects.ts` and `match/simulation.ts`;
- `packages/game-session/src/wire.ts`;
- `apps/web/src/render/combat-feedback.ts`, `skill-signatures.ts`,
  `cast-beats.ts`, `body-conditions.ts`, `body-impacts.ts`,
  `weapon-pose.ts` and `signatures/warrior.ts`.

- **No new wire and no render-only field.** Every look keys on a field
  the hit or the frame already carries:
  - `critical`, from the `damage` event's `critical`
    (combat-feedback.ts:351-352, #5506), set on the body the blow made
    a hit of, so on a sweep each struck body carries its own;
  - `interrupted`, from `interrupted` and `attack-interrupted`
    (combat-feedback.ts:391-393); `interrupt-missed` (effects.ts:2810)
    sets nothing;
  - `removedIds`, from `status-removed`, which the wire sends with its
    `statusId` (wire.ts:412-414); the art looks the category up with
    `findStatusDefinition`, as `removedHexes` is counted
    (combat-feedback.ts:372-378);
  - `targeted`, set by the client for the body named in `skill-used`
    (combat-feedback.ts:430-434), so Cleave's splashed foes are
    `targeted: false`;
  - `dead` and `blocked`, as on board D (`ImpactHit`,
    skill-signatures.ts:290-357).

  Nothing keys on an amount: the bonus damage, the armor penetration,
  the adrenaline and the disable's seconds are the catalog's.

- **An attack's cast hook never draws.** `castGlow` returns nothing for
  a skill with an `attack` (cast-beats.ts:65). All ten are attacks, so
  every look is `impact`, drawn over the strike pose. Critical Chop's
  1 s shows only as the cast bar.
- **The crit mark sits under the renderer's crit.** The renderer tints
  a critted body at 0.8 against 0.55 and slides it 5 px against 3
  (combat-feedback.ts:811-818, constants in body-reactions.ts:13-18).
  The mark is drawn at the hit's `at`, so the slide carries it with
  the body; the tint is over the whole body and the flash's lit core
  is paler than it, so both read. The catalog's `criticalWhen` and
  `onCritical` are never read: Keen Chop's mark waits for the flag,
  like Keen Arrow's glint.
- **A blocked or missed attack makes no hit.** `attack-blocked` makes
  no hit and no impact plays; no row sets `emptyTarget`. Whirling Axe
  is unblockable, so its only empty case is a miss, and a miss draws
  nothing: only "no stance" is the plain chop. Furious Axe's
  blocked adrenaline is `adrenaline-gained`, which the wire drops
  (wire.ts:481), so the "Blocked" word is all the client has. Cut.
- **Armor penetration is on no event.** The drive is drawn from the
  skill id for both Penetrating skills (decision 2).
- **Disrupting Chop's disable** is `skill-disabled` on the foe, drawn by
  the lock layer. Whether the broken action was a spell or a swing is
  not on the frame: `interrupted` and `attack-interrupted` fold into
  one boolean, so the spark serves both. Cut, no field.
- **The sweeps are per-hit loops.** Cleave's splash runs the inner
  `damage` once per reached foe (effects.ts:2995-3013), and Cyclone
  Axe and Triple Chop make one blow per foe, so the impact sees one
  hit per struck body. The art draws from the hits in order: the
  target first (`targeted`), then the rest. The frame carries `area`
  for Cyclone Axe (origin caster) and Triple Chop (origin target):
  simulation.ts:6291-6298 sets `{x, y, radius}` for a caster- or
  target-origin area, the melee path included (the same function
  awards attack adrenaline), and wire.ts:506 passes it. On any message
  with an `area` the renderer already draws the area flash
  (combat-feedback.ts:786-799): a disc at the area's centre and
  radius, in the caster's side's colour, filled at 0.12 and stroked
  2 px, gone in 0.4 s (arena-scene.ts:2673-2678). The frame's `at` is
  that centre and its `radius` is `AREA_ADJACENT`, 40 u. The art sits
  on the flash and draws its arcs from the hits, never from `radius`
  (decision 5): the flash is the radius, the swing is where it bit.
  Cleave has no `area`, so its frame carries none and it gets no
  flash.
- **Cyclone Axe draws at the caster.** The whirl is centred on
  `casterFeet`: the frame's `caster` is the hand
  (skill-signatures.ts:364-367), and for Cyclone Axe `at`, the area's
  centre, is the same point as the feet. Its impact sets
  `casterBounds` (`skill-signatures.ts:438`, #5403) from the hand,
  sized to cover the whirl, as the Arcane burden and Dark corpse rows
  do. The whirl's "back" half goes under the Warrior's body and its
  "front" half over, in two draws.
- **Nothing reaches r+8 over any body**, the health bar line, in any
  direction (row 13): the whirl's height is capped at r+2 above the
  Warrior's centre, so its stroke tops out at r+7.3; the breaker's
  throw keeps at most 0.15 of upward component, so a chop aimed up the
  screen skids the pieces sideways along the ring; the carry's bow
  widens until the curve clears the target's disc and bar when the
  splashed foe stands behind it; the fan runs at the mean reach from
  the shoulder, between the target and any foe behind it. The clamps
  are in the vocab, not left to layout.
- **Where the art sits.** On top of `axeSignature` (steel-axe.ts:571,
  options `chop`, `wedge`, `stamp`) and D's `CRIT_FLASH` (steel-axe.ts:76)
  and `FLASH_RADIUS` (:118), which the crit mark reuses at the wedge's
  tip; under the renderer's crit tint and slide; beside the gold star,
  the condition cues, the stance ring and its fade, the lock layer and
  the floats, none of which are repainted. `signatures/warrior.ts` has
  no entry for any of the ten (the Axe rows end at lacerating-chop,
  :101-110).
- **Cuts (decision 4):** Furious Axe's blocked adrenaline, Disrupting
  Chop's 20 s disable. Both are shown by what the renderer already
  draws.

## Decisions

1. **The general axe crit mark reuses D's `#fffbe8` flash**, moved
   from Decapitate's neck line to the wedge's tip, with no line. It
   keys on `hit.critical`, per hit, never on the catalog's
   `criticalWhen`. Decapitate keeps its fixed flash and line, and D's
   slices are not retrofitted.
2. **One pierce for both Penetrating skills.** Same numbers, same
   rider, nothing on the frame apart; two looks would teach the player
   two marks for one thing.
3. **Whirling Axe's strip reads `removedIds`** and looks the category
   up with `findStatusDefinition`, as `removedHexes` is counted. No
   new field.
4. **Cut:** Furious Axe's blocked adrenaline and Disrupting Chop's 20 s
   disable. The "Blocked" word and the lock layer already show them;
   no field asked for.
5. **Sweeps are drawn from the hits, never from a radius; the
   renderer's area flash is the radius.** Cyclone Axe and Triple Chop
   sit on the flash the renderer already draws from the frame's
   `area`, and their arcs run to the struck bodies, so the three
   sweeps are drawn one way and Cleave, which has no `area` and no
   flash, needs no exception.

## Out of scope

- Axe board D (#5507, slices #5524 and #5525) and retrofitting the crit
  mark onto D's rows.
- Strength boards A, B and C, and the other Warrior lines (Hammer,
  Swordsmanship, Tactics, no attribute).
- The renderer's own pieces: the weapon pose, attack star, crit tint
  and slide, condition cues, stance end fade, lock layer and floats.
- Study "intent", sound, mechanics and game code.
