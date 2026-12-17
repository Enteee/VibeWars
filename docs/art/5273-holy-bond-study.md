# Holy: Protection Prayers reversals and bonds: signature study (Monk slice 4, board B)

The fourth Monk slice of the signature skill visuals
([#5273](https://github.com/Enteee/VibeWars/issues/5273),
[ADR-0070](../adr/0070-signature-skill-visuals.md)), board B of three: the
twelve Protection Prayers skills that do not stand between a body and a
blow but answer it, share it, or change what the body is: the reversals,
the bonds and the maintained enchantments, with Zealous Benediction, the one
Protection heal. Board A is the [shields and the caps](5273-holy-guard-study.md),
board C will be the cleanses, the pacts and Rebirth. Row 0 is what this
board adds to the Holy family language of the
[smiting](5273-holy-smiting-study.md), [statuses](5273-holy-statuses-study.md),
[healing](5273-holy-healing-study.md), [worn](5273-holy-worn-study.md) and
[guard](5273-holy-guard-study.md) boards. Each skill then has a row of four
beats: the cast, the worn look, the beat where the skill does its work, and
the end or the case that tells the skill apart. Row 13 puts the kit on the
three palest shipped floors and the Training Ground grass, row 14 proves
the marks against each other and against board A's at 1.9x, with a 4v4 at
game zoom, and row 15 is the stack: five of them on one body, the turn on
reduced motion, Life Bond's pull with no caster in view, and the body after
the ends.

![Holy bond study](5273-holy-bond-study.png)

`node scripts/assets/5273-holy-bond-study.mjs` regenerates the board.
1.4 px per unit, bodies of radius 14 (`ACTOR_RADIUS`), Monk left in the
friend blue ring, the ally beside it in the same ring, a foe in the enemy
red ring where a beat needs a blow. The renderer's bands are drawn in: brass
ring at r+2.5..r+4, health bar at r+8..r+12, cast bar at r+15..r+19. Every
worn mark stays inside r+6. The shapes are in `holy-bond-vocab.mjs` on top
of `holy-guard-vocab.mjs`, so the two boards draw the same light and board
C can draw it too.

## Family language, continued

A reversal is a **hook**: board A's guard, the soft gold-white arc
(`#ffe9b0`, heart `#fffaf0`) on the top rim at r+1 u, 2 u thick, but its
blow-side end curls inward past the rim and ends in a held **drop**, a
white point in a gold halo. A guard says a blow may not land; the curl
says what lands is turned. Reversal of Fortune and Life Sheath wear the
same hook; Mark of Protection's hook is **long**, the curl carried on down
to the chest, because it turns every hit for ten seconds and not the next
one. The hook's **turn** is the board's one new beat: the drop opens on the
chest as the worn board's answer, a bloom of 4 u plus 1 u per 18 health
with a white heart, no sky and no pour, because nothing came from the
Monk; the hook flares with it and, for the two that are spent, goes with
the brass ring.

Reverse Hex's one reduced hit is a **patch**: a soft gold square, 1.7 u, on
the rim at the slot the hex left, upper right. Not an arc, because it is
one hit's worth and not a chance. A bond is a **knot**: two 2.6 u strokes
crossed at the top rim with a white point where they meet, a mark that
holds rather than shields. Life Bond's knot has a **leash**, three motes
trailing off toward the Monk's side, and its beat is the **pull**: the
Monk's half of the blow travelling the leash as a thread of seven motes
with one dark red bead (`#c84a4a`, the one red on this board), from the
knot to the Monk's hand, 300 ms. It is the only mark here that leaves the
body, and it leaves only at the beat and only toward the Monk.

The maintained enchantments wear the renderer's upkeep mote at the upper
left of the ally and the Monk's banked hand, one mote per bond, as the worn
board set down. Life Barrier is the **barrier**: board A's deeper gold
armor band (`#e8c060`, 1.3 u at r−1.3 u) closed round the whole body with a
thin white heart. Armor is the deeper gold inside the rim, a guard the
light on it; a closed band is more armor. Life Attunement is the
**attunement**: Aura of Faith's inner mote arc under the top rim for heals
up, and a hushed grey stroke (`#7c8794`) on the rim at the weapon hand,
lower right, for damage down. Vital Blessing is the **keel**: the 50%
guard's ±45° on the bottom rim, more under you; the only Protection mark
below the body's middle, so it stacks under any guard. Purifying Veil is
the **sieve**: the same ±45° as five 1.2 u dots, a guard conditions fall
through; while a condition is on the body the dots let motes fall. Air of
Enchantment is the **draft**: three motes in a V above the head at r+4.2
and r+5.8 u, joined by a faint line, the sky open for the next enchantment;
the highest mark on this board and the only one above the rim.

Zealous Benediction wears nothing. It is the healing board's bloom at its
own size and, below half health, the healing board's **return** with one
more mote: seven energy's worth flying from the ally's chest back to the
Monk's hand.

## The twelve

Numbers are the game's at rank 12 (`catalog/monk.ts`, `statuses/monk.ts`),
not the wiki's; where they differ the row says so.

**Reversal of Fortune** (0.25 s cast, 5 energy, 2 s; 8 s: the next damage
is dropped and heals up to 67). The hook forms half lit at the quarter
second, the drop last. Worn: the hook. The beat: an 80 blow is dropped, no
red and no number for it, and the turn opens at the cap, 67, 7.7 u; the
brass ring goes, the status is spent. The heal is the blow or the cap,
whichever is less (`reverse`, `Math.min(amount, cap)`): a 45 blow turns 45
at 6.5 u, and the bloom follows the blow. Unspent at 8 s: the hook thins
and goes in 400 ms, nothing on the chest. The heal is a heal, so Deep
Wound shrinks it.

**Life Sheath** (elite; 0.25 s, 5 energy, 2 s; removes one condition; 8 s:
the next damage is dropped and heals up to 84). The cast lifts the
condition first, the statuses board's grey-brown smudge curling up, and the
hook forms under it. Worn: Reversal's hook, no more; the elite is in the
title. The beat: a 120 blow is dropped whole and the turn stops at the cap,
84, 8.7 u, a unit wider than Reversal's; a blow under 84 turns as itself,
Reversal's size. With no condition the cast is the hook alone.

**Mark of Protection** (elite; 0.25 s, 10 energy, 15 s; 10 s: every hit
heals up to 49 instead; the Monk's Protection Prayers are disabled 5 s).
The long hook, its curl carried to the chest. The beat: a 60 hit turns at
the cap, 49, 6.7 u, and the hook stays, brass ring and all: ten of these in
ten seconds. A 30 hit turns 30, 5.7 u; the cap is the most a turn can be,
not what every hit lands (`damageToHealing`, the same `Math.min`). On the
Monk the disabled skills reach the client as greyed bars; the panel draws a
hushed grey hand with a dark cross to say it.

**Reverse Hex** (0.25 s, 10 energy, 10 s; removes one hex, and if one came
off: 9 s, the next damage reduced by 41). The hex lifts as the healing
board drew it and the patch forms at the slot it left. The beat: a 50 blow
lands for 9, the patch grows 60% and goes with the brass ring. With no hex
on the ally nothing forms: the glow alone.

**Spirit Bond** (0.25 s, 10 energy, 5 s; 8 s: each time a foe deals 50 or
more, heals 78, ten times). The knot ties half lit. The beat: a 60 blow
lands whole, the white strike and its number, and the knot flares 40%
wider while the answer opens at 78, 8.3 u. A 30 blow is the number alone.
The game's Spirit Bond counts ten heals, not ten attacks or spells, and
only damage from a foe; the recharge is the PvP 5 s.

**Life Bond** (2 s, 10 energy, maintained, another ally; half of each
attack's damage goes to the Monk, reduced by 25). The knot ties with its
leash over the slow cast. Worn: knot, leash, upkeep mote, banked hand. The
beat: a 60 attack lands for 30, and the other half travels the leash as the
pull, bead and all, to the Monk's hand, where 5 arrives. At range the
thread is 70 u long and still goes only to the Monk. Spells do not pull.

**Life Barrier** (elite; 2 s, 15 energy, 5 s, maintained, another ally;
damage taken reduced 44%; ends when the Monk falls below half health). The
band closes round the body from the top. The beat: a 50 blow lands for 28
and the band brightens 250 ms, no point, no rays, nothing was blocked. The
end: the Monk below half, the band cracks in four places and goes with the
ring and the mote; the hit that ends it is still reduced.

**Life Attunement** (2 s, 10 energy, maintained; healing on the ally ×1.43,
their weapon damage ×0.7). The mote arc and the grey hand stroke form over
the slow cast. The beat, a heal: 100 lands as 143, the healing board's
bloom at 11.9 u instead of 9.6, and the mark adds nothing to it. The case,
a swing: a 20 roll lands for 14, the number in the hush grey. Attack skill
bonuses are not touched, only the weapon roll.

**Vital Blessing** (0.75 s, 10 energy, 2 s, maintained; +168 maximum
health). The keel forms on the bottom rim. The land is the health bar: the
same health is now a smaller share, 0.8 becomes 0.62, no number, no bloom.
The end: the keel fades and the bar climbs back; health never changed, the
ceiling did.

**Purifying Veil** (1 s, 5 energy, 6 s, maintained; conditions on the ally
run out 41% faster; removes one condition when it ends). Five dots light
along the top rim, the middle first. Worn with a condition: the smudge
waits under the sieve. The beat: the dots let motes fall and the smudge
lifts early. The end: the veil goes and takes one condition with it, the
smudge lifting off whole. The game's 41% is flat, not the wiki's 5..50%.

**Air of Enchantment** (elite; 0.25 s, 5 energy, 8 s, another ally; 9 s:
enchantments cast on them cost 10 less). The three motes rise above the
head, the middle one lowest. The beat, another enchantment cast on them: a
thread runs from the middle mote down to the brass ring for 250 ms as
Guardian forms under it. The end: the motes dim, the line between them
first.

**Zealous Benediction** (elite; 0.75 s, 10 energy, 4 s; heals 150, and if
the ally is below half health the Monk gains 7 energy). A plain heal's
cast toward an ally at 30%. The land: the healing board's bloom at 150,
12.3 u, the widest heal in Protection. The beat, below half: the return,
seven energy's worth of motes from the chest to the Monk's hand, and +7 in
the cast-bar blue over the Monk. Above half the bloom lands and nothing
comes back: the return is the tell that the ally was in danger.

## Apart from each other

Row 14 at 1.9x. The 50% guard, the hook and the sieve: one arc, one arc
that curls to a drop, five dots, three marks on the same ±45° of the top
rim, one per family question: may it land, what happens when it does, how
long does it stay. The knot, the worn board's lamp and the patch: a crossed
point on the top rim, a point at the heart side inside the rim, a square on
the rim off to the right; three small bright things in three places with
three shapes. The 4v4 at game zoom in the dark hall: a Barrier, a Reversal
under a swing, a Life Bond pulling to the Monk under a cast, an Air; at
14 px the band, the curl, the crossed point and the V above the head are
each one bright stroke. Deflection's guard with its armor band, the barrier
and the keel: a band behind an arc, a band alone and closed, an arc alone
and below. Armor is the deeper gold inside the rim and a guard the light on
it, and the two never swap.

Row 15 at 2.4x, the stack: Reversal, Life Bond, Life Barrier, Vital
Blessing and Air of Enchantment on one body. The knot sits on the hook's
heart-side end and the hook's curl is clear of it; the band inside, the
keel below, the draft above, one upkeep mote for the three maintained.
Six marks and nothing past r+6, none on another body.

## Floors

Row 13: a Barrier with its mote, a Reversal under a swing, a Life Bond with
its leash and a Veil, on the heavenly ground, snow, wet sand and the
Training Ground grass. On the heavenly ground the gold halos go to the
floor's value and the white hearts of the hook, the knot and the sieve
carry; the barrier's deeper gold carries best, and the drop's white point,
the smallest thing on the board, holds. Snow is where the leash's three
motes, the finest mark here, are clearest. On wet sand the leash's motes
thin and the knot's point does not. On the grass everything carries.

## Reduced motion

Still frames. A worn mark is its full frame from the cast's last 0.1 s, no
drawing-in and no fade. The turn is the hook lit at full with no flare and
the bloom standing at full size on the chest for 0.6 s, no settle motes
drifting. Life Bond's bead does not travel: the thread stands and the bead
sits at the Monk's hand for the 300 ms. The sieve's motes do not fall; the
smudge is simply shorter-lived. The draft's thread to the ring is a still
line for its 250 ms. The marks are there, then not.

## For the renderer

- Every enchantment here is `cast` on the Monk plus `onBody` on the wearer
  for as long as the status lasts; the hook, the patch, the knot, the
  barrier, the attunement, the keel, the sieve and the draft are worn marks
  keyed on the status id, the bare skill id (`reversal-of-fortune`,
  `life-bond` and the rest). The upkeep mote and the banked hand are the
  worn board's rule for `maintained` and need nothing from this board.
- **The reversals' heals arrive in the attacker's message, and most of
  them make no impact.** Reversal of Fortune's and Life Sheath's
  `reversesNextDamage`, and Mark of Protection's `damageToHealing`, turn
  the hit inside the attacker's own resolution (`effects.ts`, `reverse` and
  `turnToHealing`): the ally gets a `heal` event with no skill id in the
  attacker's message, and Reversal and Sheath emit `status-expired` for
  their own id beside it. When the attacker's blow is a skill, that message
  carries the attacker's skill, not the Monk's; when it is a plain weapon
  swing, the common case, `cause` is not `skill` and `body-impacts.ts` and
  `signatureStrikeOf` build no impact at all. So the turn is not keyed on
  anything and cannot be an impact rule. It is a **client-side join read
  from the message log**: a `heal` event at a body that wears a hook from
  `onBody`, or whose hook's `OnBodyEnd` lands in the same frame, draws the
  turn on the chest and flares the hook; the hook's end fade is skipped for
  a hook spent in the frame of its own turn, so the two do not play
  together. The number is the renderer's own, from the event's `amount`.
- **Spirit Bond's heal is its own.** The `bearer-takes-damage-from-foe`
  trigger heals under `monk.spirit-bond`, so an `impact` keyed on it
  arrives with `healed`; the bloom is `healedFor` through the healing
  board's ladder and the knot's flare is keyed on the same hit, no join.
  The tenth heal ends the status in the same tick (`endsAfterTriggers:
10`): the knot's end fade is the status row's, and it is the plain fade.
- **Life Bond's pull is a join.** The redirect (`simulation.ts`,
  `redirectsDamage`) takes the half out of the ally's packet and lands it
  on the Monk as a separate typeless `damage` with no source and no skill
  id. The pull is drawn when a damage lands on a Monk whose banked Life
  Bond's wearer took an attack hit in the same message; it travels from
  that wearer's knot to the Monk's hand. Without that join the renderer
  shows the two numbers and nothing between them, which is still correct.
- **Life Barrier's and Purifying Veil's ends are events the renderer does
  not read yet.** The trigger removes Life Barrier under `monk.life-barrier`
  when the Monk is below half, and Purifying Veil's end removes one
  condition under `monk.purifying-veil`, each a `status-removed` logged in
  that skill's own message. But `impactsFor` and `effectOf` in
  `body-impacts.ts` handle neither `status-removed` nor `status-expired`,
  and `signatureStrikeOf` counts a removal only on a body the strike
  already touched, so today nothing arrives for either. The path these two
  need, named: read the `status-removed` events of a message logged under
  the enchantment's own id and hand them to that id's art as its end cue.
  Until it exists, the crack and the lifting smudge are **intent**, and
  both ends play as the status row's plain fade, like every other end on
  this board. The Veil's motes falling while a condition is on the body
  have no event either way.
- **The passive marks send nothing.** Reverse Hex's `nextDamageReduction`,
  Life Barrier's `damageTakenMultiplier`, Life Attunement's two
  multipliers, Vital Blessing's `maxHealthBonus`, Purifying Veil's
  `conditionsExpireFaster` and Air of Enchantment's
  `enchantmentsOnBearerCostLess` are status fields that `damage.ts`,
  `activation.ts` and the status clock read with no event kind of their
  own. The patch's pop, the barrier's brightening, the hush-grey number,
  the bar's shift, the sieve's falling motes and the draft's thread to the
  ring are **intent**. What the renderer draws today for them is the still
  mark and the hit's own white strike and number; a small number next to a
  barrier is the barrier doing its work. The patch's end after its hit
  goes through the status row and is a plain fade.
- **Zealous Benediction** is a plain spell: an `impact` keyed on
  `monk.zealous-benediction` with `healed` on the ally; the bloom is
  `healedFor` through the healing ladder. The 7 energy is the Monk's own
  energy change in the same message and the return is drawn from the pair,
  as the healing board's returns are. Above half there is no pair and no
  return.
- Mark of Protection's cost on the Monk is the `skill-disabled` event the
  client already draws as the greyed skill bars; the hand on this board is
  the study's way of saying it, not a new mark.
- The same ids arrive at the cast with `marked` only; a marked-only hit
  draws the cast's glow and nothing on the ally, the worn mark follows from
  `onBody`. Reverse Hex on a body with no hex is a marked-only hit and no
  status: the glow and nothing after.
- Every mark on this board sits inside r+6 and takes nothing from the
  ground; the pull is air art between two bodies for 300 ms and is clipped
  by nothing.

## Out of scope

Board C of this slice (the cleanses, the pacts and Rebirth), Divine Favor,
a redirect or reversal event on the frame, the renderer's strike and
number, the greyed skill bars, the healing ladder's numbers, mechanics.
