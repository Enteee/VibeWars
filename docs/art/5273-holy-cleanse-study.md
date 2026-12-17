# Holy: Protection Prayers cleanses, pacts and Rebirth: signature study (Monk slice 4, board C)

The fourth Monk slice of the signature skill visuals
([#5273](https://github.com/Enteee/VibeWars/issues/5273),
[ADR-0070](../adr/0070-signature-skill-visuals.md)), board C of three: the
twelve Protection Prayers skills that take something off a body or hold
one still: the nine cleanses (five for conditions, one that moves them, one
for the party, two for hexes), the two pacts and Rebirth. Board A is the
[shields and the caps](5273-holy-guard-study.md), board B the
[reversals and the bonds](5273-holy-bond-study.md). Row 0 is what this
board adds to the Holy family language of the
[smiting](5273-holy-smiting-study.md), [statuses](5273-holy-statuses-study.md),
[healing](5273-holy-healing-study.md), [worn](5273-holy-worn-study.md),
[party](5273-holy-party-study.md), [guard](5273-holy-guard-study.md) and
[bond](5273-holy-bond-study.md) boards. Each skill then has a row of four
beats: the cast, the worn look or the target, the beat where the skill does
its work, and the end or the case that tells the skill apart. Row 13 puts
the kit on the three palest shipped floors and the Training Ground grass,
row 14 proves the marks against the Smiting removals and the statuses
board's honor at 1.9x, with a 4v4 at game zoom, and row 15 is the cases: a
body in trouble at 2.4x, the wipe on reduced motion, the draw with no
caster in view, and the body after the ends.

![Holy cleanse study](5273-holy-cleanse-study.png)

`node scripts/assets/5273-holy-cleanse-study.mjs` regenerates the board.
1.4 px per unit, bodies of radius 14 (`ACTOR_RADIUS`), Monk left in the
friend blue ring, the ally beside it in the same ring, a foe in the enemy
red ring. The renderer's bands are drawn in: brass ring at r+2.5..r+4,
health bar at r+8..r+12, cast bar at r+15..r+19, the renderer's violet hex
arc over the bar on a hexed body. Every worn mark stays inside r+6. The
shapes are in `holy-cleanse-vocab.mjs` on top of `holy-bond-vocab.mjs`
and beside `holy-party-vocab.mjs` (the vigil, the rise, the hollow and the
spill), so all three Protection boards draw the same light.

## Family language, continued

Smiting removes by burning. The statuses board's Smite Condition eats the
smudge from below with a white flash, Smite Hex rays the pane and shatters
it, and the foes around pay. Protection removes by **wiping**: the palm's
stroke, a soft gold-white arc (`#ffe9b0`, heart `#fffaf0`) at r+1 u, 2.2 u
wide, sweeps over the left shoulder from 22° to 83° off the top, and under
it the smudge lifts a third of a radius, thins, and gives up grey motes
(0.8 u, `#9a948a` and `#ffe9b0` by turns) that drift up no higher than r+6.
Nothing flashes and nothing is edged. The family rule from the healing
board holds: edged reads as damage, soft reads as help, and a cleanse is
help. The heal that follows a wipe is the mend board's pour, sized by the
ladder (7 u at 70, 14 u at 150 and above) and unchanged; what a cleanse
adds is only the wipe before it. The five single-target condition cleanses
share one wipe on purpose. Their names are in what follows it: one smudge
or two or all, a pour or none, and what else is on the body.

Conditions sit where the renderer's cues put them, the first at the
statuses board's slot on the left shoulder (0.55 r out, 0.75 r up), the next
ones outward along the shoulder 0.3 r apart, the third still inside r+6.
The **ember** is Burning's smudge: the same four grey-brown discs with an
orange heart (`#e0883a`, white point inside) and one ember mote above. It
is there so Extinguish's one paid heal reads, and it is the renderer's
Burning cue with nothing added but the heart.

The **draw** is Draw Conditions' beat and the only grey thing that crosses
a floor on a Holy board: the smudges travel from the ally's shoulder to the
Monk's along a sagging grey thread (0.8 u, `#6e6a5c` at 0.45), five grey
motes trailing the head, 300 ms, then the thread fades and the smudges sit
on the Monk. The Monk's gain is the worn board's answer on the chest, no
pour, because nothing came from the sky.

A hex leaves a Monk's ally three ways. Smite Hex's **shatter** is the
statuses board's. The **pale lift** is Divert Hexes' and Convert Hexes'
without a Necromancer hex: the pane rises half a radius off the right
shoulder, no ray, thinning as it goes, gone at the top. The **gilding** is
Convert Hexes' with one: the pane rises the same way and turns gold as it
does, a 0.38 r gold disc (`#e8c060`) with a white heart over it, taken up
and kept. What it leaves is the **tiles**: deeper-gold 3 u squares inside
the rim at r−1.5, from 25° right of the top along the right shoulder, 20°
apart, a white point each, one per Necromancer hex turned. Board A's armor
gold, inside the rim like every armor on these boards, so a player reads
"armor"; several and inside, where Reverse Hex's patch is one and on the
rim.

A pact is a Monk hex on a foe, Holy gold on a red body. The **binding** is a soft gold ring (`#ffe9b0`, 1.2 u) of 0.32 r round
the foe's weapon hand, 0.85 r out and 0.1 r down, where the statuses
board's honor disc sits; the hand is hushed grey inside it (`#7c8794`,
0.17 r, a dark point) and a white point sits on the ring's top. Smiting's
honor lights the hand and throws motes off it; the pact holds it, closed
and still. The renderer's violet hex arc stands over the bar as for any
hex. The **snap** is the pact ending: the ring parts into two arcs that fly
0.4 r off the hand and fade in 300 ms, a white point where the ring was.
Amity's cast has the **adjacent ring**, a soft gold ring running out to
40 u from the Monk at the bar's end, soft where Smiting's bursts are edged.

The **recall** is Rebirth's teleport. A resurrection on the party board is
the vigil over the corpse and then the rise standing on it. Rebirth's rise
stands beside the Monk instead: the corpse fades where it lay and gold
motes (`#ffd978`, white by thirds) arc 1.6 r high from the one to the
other, the head first and eight behind it. On the Monk the party board's
hollow opens at the heart: Rebirth spends every point of energy, and the
hollow is what the party board gives a Monk whose light left their own
body.

## The twelve

**Mend Condition** (0.75 s cast, 5 energy, 2 s; one condition off another
ally, 57 if one came off). The hand: the healing board's gathering glow
toward the ally, and at the bar's last tenth the stroke begins on the
shoulder. The wipe at half: the stroke two thirds across, the smudge a
third of a radius up and thinning, the first motes. The beat: the smudge
gone, its last motes at r+6, and the heal pours, 57 at 7 u with the bloom
and the settle. The case, no condition: the glow and nothing. The remove
finds nothing, the conditional heal does not fire, and the ally is as it
was.

**Mend Ailment** (0.75 s, 5 energy, 5 s; one condition off an ally, 57 for
each still on them). The same cast on an ally wearing three, the middle one
the ember. The wipe: the first smudge lifting, the other two still beside
it, what goes and what stays in one frame. The beat: two remain, so 114, an
11 u pour with the ember still burning at the shoulder. The case, the last
condition: the wipe runs and the pour does not, because zero remaining is a
heal of zero, which the game does not send.

**Dismiss Condition** (0.75 s, 5 energy, 3 s; one condition off an ally, 63
if the ally is enchanted). The cast on an enchanted ally, the brass ring
the thing to look at. The wipe, unchanged, inside the ring; nothing of the
ring lights. The beat: 63, a 7 u pour. The ring is the condition for the
heal, not the removal: an enchanted ally with nothing to remove is healed
63 all the same, the wipe skipped. The case, not enchanted: the wipe alone,
no pour, no number.

**Mending Touch** (0.75 s, 5 energy, 6 s, touch; two conditions off an ally,
51 for each that came off). The hand, adjacent: the healing board's touch,
the palm flash between the two bodies, no sky. The wipe, doubled: both
smudges lift under one stroke, each with its own motes. The beat: 102, a
9.8 u pour. The case, one condition: one wipe and 51, the ladder's bottom.

**Restore Condition** (elite; 0.75 s, 5 energy, 2 s; every condition off
another ally, 58 for each). The elite sigil over the Monk's cast, an ally
at 45% wearing three, the ember first. The wipe, tripled: the whole
shoulder lifts under one stroke, the ember's orange going grey as it rises.
The beat: 174, the widest pour on the board at 14 u, the bloom at its
biggest. The case, one condition: one wipe and 58; at one condition the
elite's picture is Mend Condition's and the sigil tells them apart, as the
worn board's rule says.

**Draw Conditions** (0.25 s, 5 energy, 4 s; every condition moves from
another ally to the Monk, who gains 22 for each). The hand, a quarter
second: the glow and no stroke; the grey thread forming at the ally's
shoulder. The draw at half: two smudges crossing on the thread, the ally's
shoulder already clear. The beat: the smudges sit on the Monk's shoulder,
the thread fading, and the Monk's gain is the answer on the chest, 44 for
two. The case: the Monk wears both conditions, nothing gold left; the
Monk's cues are the renderer's existing ones.

**Extinguish** (1 s, 15 energy, 12 s; one condition off every party member,
82 to each whose Burning came off). The hand, a second, no target: the glow
over the Monk's own hand, as the party board's self casts do. The land: the
party board's spill runs from the Monk's feet, soft, and as it passes each
ally the wipe starts on them, the clean ally getting the wave and nothing
on the body. The beat: the burning ally's smudge gone and 82 poured; the
other ally's smudge gone and no pour. The case, the Monk burning too: the
party is the Monk as well, the Monk's own shoulder wiped and the pour on
them.

**Convert Hexes** (1 s, 15 energy, 12 s; every hex off another ally, then
+10 armor per Necromancer hex for 17.6 s). The cast on an ally wearing two
panes, outward in the right shoulder slot. The gilding: both panes lift
half a radius and turn gold as they rise. Worn, 17.6 s: two tiles inside
the rim, a white point each; the hex arc gone, no brass ring, because the
status is a skill-effect and not an enchantment. The case, a Mesmer hex
only: the pale lift and nothing stays. The status is worn with zero stacks
and the tiles are the stacks, so the body shows nothing.

**Divert Hexes** (elite; 0.75 s, 5 energy, 8 s; up to three hexes off an
ally, the count scaling 1 to 2.6 and rounded, a condition for each, up to
three, and 63 for each hex). The sigil, an ally at 50% with two panes and two smudges, both
shoulders full. The beat, both shoulders: the panes lift pale on the right
and the conditions wipe on the left, violet and grey going together. The
land: 126, an 11.9 u pour, both shoulders clear; the amount counts hexes,
and the pour says "two hexes". The case, one hex and three conditions: one
pane, one wipe with two left, 63.

**Pacifism** (2 s, 10 energy, 15 s; a hex on one foe for 7.2 s: it cannot
attack, and the hex ends when a foe damages it). The hand, two seconds,
the slowest cast on the board: the glow toward the foe and the binding
drawing itself closed as the bar fills, half a ring at half. Worn: the
binding closed, the hex arc over the bar; the foe may cast and cannot
swing. The snap: an ally strikes the foe for 40 and the hex ends in the
same message, the ring parting over the renderer's own strike and number.
The case, bleeding: the foe wears a condition and its bar ticks, and the
binding holds. Pacifism ends on damage from a foe and degeneration is
nobody's; the game keeps it on, so the art does.

**Amity** (elite; 0.25 s, 5 energy, 20 s; a hex on every adjacent foe for
10.4 s: they cannot attack, and any damage ends it). The hand, a quarter
second, no target: the glow over the Monk's own hand, the sigil, and the
adjacent ring to 40 u, every foe inside it with the binding drawing closed
and the far foe with nothing. Worn: three bindings, one hex arc each, the
Monk unhexed and unenchanted in the middle; at game zoom three white
points on three hands. The snap, one of them: an ally's strike lands on
one foe and its binding parts, the other two hold, one status per foe. The
case, bleeding: unlike Pacifism, degeneration ends Amity; the drip and the
snap in one frame with no strike and no attacker is the frame that tells
the two pacts apart.

**Rebirth** (5 s, 10 energy, no recharge; a dead ally stands beside the
Monk at 25% health and 0 energy, skills disabled 4.4 s, the Monk's energy
gone). The vigil at 2.5 s: the party board's resurrection cast, motes from
the sky onto the corpse and the pool gathering, because Rebirth is a spell
at range and not a touch. The vigil at 4.8 s: the longest in Protection
and in the whole Monk set. The land: the corpse fades where it lay, the
rise stands beside the Monk, a 10 u column with the body upright at 25%,
the recall arcing between, and the hollow opens on the Monk's heart. The
case, a second on: the risen ally at a quarter bar with the hushed hand
(skills disabled, the client's greyed bars), the hollow dimming on the Monk.
No recharge: the hollow is the cost.

## Apart from each other

Row 14 at 1.9x. Smite Condition's burn, the wipe and the ember still: a
white flash eating the smudge from below, a soft stroke passing over it
with grey motes off the top, and a smudge lit orange at the heart that
neither touches until it is theirs. The statuses board's honor, the binding
and the tiles beside Reverse Hex's patch: a lit disc throwing motes up
against a ring round a hushed hand, and several deeper-gold squares inside
the rim against one light square on it. The 4v4 at game zoom in the dark
hall: a Monk with the hollow under an Extinguish wave, a wipe, the tiles, a
risen ally at a quarter bar with the hushed hand, a bound foe and one whose
binding snaps; at 14 px each is one bright mark. Smite Hex's shatter, the
gilding and the pale lift: violet shards and a flash; a pane going up and
turning gold; a pane going up and thinning. Three ways a hex leaves, each
one shape.

Row 15 at 2.4x, the body Divert Hexes is for: two panes, three smudges with
the ember among them, and one tile from an earlier Convert. Both shoulders
full, the tile between them inside the rim, nothing past r+6, the bar at
40%. Every mark keeps its place when the others are there.

## Floors

Row 13: a wipe under the Monk's cast, the tiles with an ember beside them,
a bound foe and the spill, on the heavenly ground, snow, wet sand and the
Training Ground grass. On the heavenly ground the stroke's gold goes to the
floor's value and the smudge, dark on pale, carries best of all; the
binding's white point and the tiles' hearts hold; the spill is the faintest
thing, as on the party board. On snow the wipe's grey motes are closest to
the floor and are read against the body, which is where they are. On wet
sand the floor is nearly the stroke's hue and the white hearts do the work;
the smudge's two greys separate from the sand by being colder. On the grass
everything carries.

## Reduced motion

Still frames. The wipe is the stroke standing at full over a shoulder
already clear, no lift and no motes; the pour and the bloom stand at full
for 0.6 s with no settle drifting. The smudge was there, then it is not,
and the stroke says why. The draw does not travel: the thread stands with
the smudges at the Monk's end for the 300 ms. The gilding is the gold disc
over the pane at rest, then the tiles. The binding does not draw itself
closed and the snap is the two arcs standing apart for their 300 ms. The
recall is the corpse gone and the rise standing, no arc of motes. The marks
are there, then not.

## For the renderer

- **Every removal is an event, and the cleanse is the message.** The
  `remove-status` effect emits `status-removed` with the condition's or
  hex's own `statusId`, one per status removed (`effects.ts`). Its
  `sourceSkillId` is the skill that put the status on, the hex's or
  condition's own, not the cleanse; the cleanse is the message's `skillId`,
  which is what the art is keyed on. The client does not keep the
  `statusId` either: `signatureStrikeOf` (`combat-feedback.ts`) folds
  every `status-removed` on a body into one `removed` count. So the wipe
  and the lift are **the skill's look, not the event's**: every cleanse on
  this board removes one kind only, conditions or hexes, and its art draws
  the wipe or the lift `removed` times. Which slot lifts is the condition's
  own worn mark ending in that frame (`OnBodyEnd`), the join board A uses
  for Shield Guardian. Smite Condition and Smite Hex are their own skills,
  which is how the burn and the shatter stay theirs.
- **A body only stripped is not a hit unless the art asks.** `removed`
  counts on a body the strike already touched and makes no hit of its own,
  so Mend Ailment on the last condition, Dismiss Condition on an
  unenchanted ally, Draw Conditions' ally and Convert Hexes' ally, every
  wipe without a pour, would draw nothing. Every single-target cleanse
  here sets `emptyTarget: true`, which lands the `skill-used` target as a
  hit; on a hit with no removal and no heal the art draws nothing, so Mend
  Condition's clean case is still the glow and nothing.
- **Every cleanse heal is a `heal`.** `applyHeal` pushes `{ kind: "heal",
targetId, amount }` and the client's impact carries `healed`; the pour is
  `healedFor` through the healing board's ladder, nothing per condition. A
  heal of zero (Mend Ailment on the last condition) is not sent: `applyHeal`
  returns before the event when the amount is not positive. Draw Conditions'
  and Divert Hexes' "gain" is the same `heal` event.
- **Dismiss Condition's heal does not need a removal**: the `if` reads
  `target-has` enchantment, not "removed", so a `heal` can arrive with no
  `status-removed` beside it; the pour plays alone.
- **The draw is two events per condition.** `transfer-conditions` emits
  `status-removed` on the ally and `status-applied` on the Monk for the
  same id, then the Monk's `heal`. The thread is a client-side join: a
  `status-applied` for a condition on a Monk in the same message as a
  `status-removed` for the same id on an ally, under `monk.draw-conditions`,
  draws the thread from that ally's slot to the Monk's. Without the join the
  renderer shows the ally's cue leaving and the Monk's cue arriving, which
  is still correct.
- **Extinguish's heal is only where Burning left**: `perRemovedStatusId:
"burning"`, so a party member whose other condition was removed gets a
  `status-removed` and no `heal`, and with it no hit: `emptyTarget` lands
  only the `skill-used` target, which for a party spell is the Monk, never
  a hit. The wipe on a member Extinguish only stripped is therefore
  **intent** until a path exists that makes a hit of a body a message
  stripped, named here as that: a removal-only hit, asked for by the art.
  The spill is `cast` art at the Monk's feet with no target, as the party
  board's self casts.
- **Convert Hexes' tiles are stacks.** The status `convert-hexes` arrives
  as `status-applied` with its stacks from `stacksPerRemovedOfProfession`
  (one per Necromancer hex); the tiles are the stack count, so zero stacks
  draws nothing. Its category is `skill-effect`: no brass ring.
- **The pacts end as `status-expired`.** Both are `endsWhenTriggered`;
  Pacifism's trigger is `bearer-takes-damage-from-foe` (an offender is
  required, so degeneration does not fire it), Amity's is
  `bearer-takes-damage` (`recordDamage`, "any damage or degeneration"). The
  `status-expired` lands in the foe's own attack message, which is not
  keyed on `monk.pacifism` or `monk.amity`, and `impactsFor` and
  `signatureStrikeOf` handle no `status-expired` anyway: no impact. The
  snap is a **client-side join on the worn mark going**, as board A's
  Shield Guardian block: the binding's `OnBodyEnd` is the snap's first
  frame, and the two arcs fly from where the ring was. Amity is one status
  per adjacent foe, each applied under `monk.amity`. The binding is a worn
  mark on the foe keyed on the status id, from `onBody`.
- **Rebirth is `resurrected` then `teleported`.** The `resurrect` effect
  emits `resurrected` for the corpse and, with `at: "caster"`, `teleported`
  with the Monk as `toId`; then `skill-disabled` per skill on the risen ally
  and the Monk's `energy-loss`. The party board's note stands: the client
  has no branch for `resurrected` yet, so today no rise plays; with it, the
  rise is drawn at the body's new position when a `teleported` for the same
  target is in the same message, and the recall from the old one. The
  hollow is the Monk's own energy change, as the party board's Infuse.
- The `cast` for each is the Monk's glow and the stroke's first tenth; the
  stroke itself plays on a hit with `removed` above zero, so a cast on a
  clean ally (Mend Condition's case) shows the glow and nothing.
- Every mark on this board sits inside r+6; the draw's thread, the adjacent
  ring, the spill and the recall are air or ground art between bodies, and
  the thread and the recall are clipped by nothing.

## Out of scope

Divine Favor, the renderer's condition and hex cues themselves, the greyed
skill bars, the healing ladder's numbers, the respawn column, mechanics.
