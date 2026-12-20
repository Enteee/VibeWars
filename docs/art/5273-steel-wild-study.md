# Wilderness Survival, the stances: signature study (Ranger slice, board G)

Part of #5273. Board G of the Ranger's line: the five Wilderness
Survival stances, Natural Stride, Serpent's Quickness, Storm Chaser,
Melandru's Resilience and Dryder's Defenses, the no-attribute stance
Storm's Embrace, the two Wilderness Survival self skills, Troll Unguent
and Scavenger's Focus, and Archer's Signet as the ninth, the Expertise
elite signet board F left without a look. The board is
[`5273-steel-wild-study.png`](5273-steel-wild-study.png), drawn by
`scripts/assets/5273-steel-wild-study.mjs` from
`scripts/assets/steel-wild-vocab.mjs`. That vocabulary stacks on board
F's `steel-footwork-vocab.mjs` (the vane, the take ring, the fade, and
through it board E's quiver fletch, boards A to D and the Warrior's
stance band, `steel-stance-vocab.mjs`), and takes board C's rim rule
for a worn mark that is not a stance (`steel-signets.ts`). The doc is
the reasoning and the renderer notes.

The board takes boards A to F whole: the point, the smear, the strike
and the push
([`5273-steel-arrows-study.md`](5273-steel-arrows-study.md)), the pin
([`5273-steel-interrupts-study.md`](5273-steel-interrupts-study.md)),
the arrow that changes
([`5273-steel-volleys-study.md`](5273-steel-volleys-study.md)), the
plain arrow that pays
([`5273-steel-payoffs-study.md`](5273-steel-payoffs-study.md)), the
fletch at the quiver slot
([`5273-steel-preparations-study.md`](5273-steel-preparations-study.md))
and the vane on the band, its take ring, its shed and its fade
([`5273-steel-footwork-study.md`](5273-steel-footwork-study.md)). It
adds **one idea across all nine: the Ranger weathers the wild.** Each
one is about what lands on the Ranger, a hex, a storm, a condition, a
wound, and the look is what the wild left on it. Six are 0 s stances,
so their looks live in the renderer's stance band while the status is
worn and in the status's `end` beat. Troll Unguent, Scavenger's Focus
and Archer's Signet are not stances and wear no band. None lands on a
foe. Three answer what lands in a message of their own: Serpent's
Quickness breaks, Storm Chaser and Scavenger's Focus feed. What
separates the nine is the mark and what the frame really carries:
`moving`, `facing`, `startedAt`, `endedBySwing`, `spentBy`,
`removedIds`, `energy`. Speed, block chance, pips, armour, recharge and
condition length are amounts and are never read.

## Family language

**Bark along the band.** The renderer's band is board F's: a flat pale
steel band at r+1.25 (`STANCE_BAND_OFFSET`), one band however many
stance-category statuses are worn, three pale streaks behind the body
while it moves (`stanceStreak`). Board F stood green vanes **off** that
band. Board G lays its marks **along** it, bark and weather: bark
(`#7a5634`) edged bark-dark (`#3a2614`) so it holds on grass and on
stone, with lit thorns (`#c49a62`). A mark that curves with the band is
never a vane, at any zoom. The marks start at r+2, the band's outer
edge. Elites carry gold (`#d4a72c`), board A's rim moved onto the mark
as board F moved it to the quill: the tips of Melandru's roots, the
edge of Scavenger's beak, the rim of Archer's seal. The serpent's eye
is gold too, a speck, not an elite's rim.

**Where the mark lies says what it does.** Board F's grammar holds,
with the wild's shapes in it:

- **The hedge, along the band's front.** A bark arc centred on
  `facing` with thorns standing 2.2 u off it, the attack turned: a
  block. Three thorns on one 1.3 rad arc is Natural Stride's 50% guard.
  Five thorns on a doubled 2.2 rad arc, the second arc 1.6 u out and
  shorter, is Dryder's Defenses' 75%.
- **The runner, off the band's back.** The speed mark. While `moving`
  is set, a bark tendril trails 4 u along `moving` in one slow S with
  a curl at its tip; while the body stands, it lies coiled to a curl on
  the band behind `facing`. The three movers wear it: Natural Stride
  plain, Storm Chaser's tipped with a storm fork, Storm's Embrace's
  wrapped in a storm cloud along the back.
- **The fork, at the runner's tip.** A 3 u storm-white zig (`#eef3f9`)
  edged Energy blue (`#79c0ff`), pointing back along the runner, so it
  never reaches past the runner's tip: the Ranger runs after the storm.
  Storm Chaser.
- **The cloud, along the band's back.** A storm-grey arc (`#8a96ab`,
  dark `#39404f`) wound 1.6 rad round the back, thick and soft-edged,
  lying on the band: the storm held close. Storm's Embrace.
- **The serpent, along the off-hand flank.** An olive snake (`#a3b24e`,
  dark `#45501c`) lying along the band at `facing` turned -1.3 rad,
  1.2 rad long, waving across it, head to the front with a gold eye.
  Serpent's Quickness.
- **The roots, under the band.** Three crooked bark roots, 4.2, 5.4
  and 4.2 u, from the band's bottom down toward the floor, gold-tipped:
  rooted in the wild whatever it throws. Melandru's Resilience, the
  elite. They face nowhere: screen-down whatever the facing.

**Not stances, so no band.** Troll Unguent's regeneration is an
enchantment, so the renderer draws its brass ring at r+3.25
(`ENCHANT_RING_OFFSET`) and the salve sits there: three dabs of salve
(`#a9c95a`, dark `#4f6a24`) on the brass at the bow-hand side, `facing`
turned 0.9 rad. Scavenger's Focus and Archer's Signet are
`skill-effect`s, board C's case: the worn mark sits on the body's own
rim, r-4.5..r-0.5, and slides round the nearer way until it clears the
rim's top (0.5 rad each side of screen-up). Scavenger's is a hooked
bone **beak** (`#e6dcc4`, dark `#5a4a34`), 0.2 rad off `facing`, gold
edged. Archer's is a round gold **seal** with an iron face and a steel
bow, at the off-hand side, `facing` turned -1.7 rad. A hook and a disc.

**The top of the band is not kept free**, as board F's doc says (§
Family language there): the hedge, the serpent and the runner key on
`facing` and `moving`, the cloud on the back, the roots on screen-down,
so a Ranger facing up-screen puts its hedge there and one running
down-screen its runner. What keeps Arcane's charm row readable is
contrast, not a reserved sector. Board F's vocab header still said the
top "stays free: it is Arcane's"; this study's PR brings that header
line into line with the doc. The rim's top, board C's rule, stays free
for the beak and the seal.

**The take is board F's.** A stance has no cast and no cast bar, so the
band and the mark appear at once with the pale ring leaving the band
over 150 ms from `startedAt` (`taken`). Scavenger's Focus takes on
board C's **set** instead, an iron ring closing from r+4 onto the rim,
150 ms from `startedAt`. Troll Unguent and Archer's Signet take on their
cast: a squat clay pot (`#a0673a`) in the hand, the salve rising to its
lip over the 3 s; a gold seal whose rim closes round over the 1 s, the
bow on its face at the end.

**The ends.** Natural Stride broken by a gained hex or enchantment
**withers**: the whole mark drops 1 to 6 u straight down and shrinks to
0.7, fading, two bark flecks falling ahead of it, 250 ms. It plays when
the end beat's frame has `spentBy`. It is not board
F's shed: nothing the Ranger did threw it; the wild left it. Serpent's
Quickness's break is its own message, the serpent **snapped** in two at
the Ranger, played with the plain fade. Every other end, the run-out, a
new stance replacing the old, a strip, is board F's plain 300 ms fade,
and the board does not tell those three apart because the frame cannot.

**The feeds.** Storm Chaser and Scavenger's Focus pay in a message of
their own with one `energy-gain` on the Ranger. Storm Chaser's
**catch**: a fork strikes the runner's tip from beside it and one Energy
bead rises from the tip into the band, 250 ms. Scavenger's **peck**: the
beak opens and two Energy beads are drawn into it from in front, the
nearer the brighter, 250 ms.

**Nothing of ours loops, and nothing keys on an amount.** No thorn
quivers, no cloud drifts, no root grows with the conditions worn. The
runner's two states key on `moving`, a frame field, not on time. The
1.33, the 1.25, the 50%, the 75%, the 33%, the +4 and +1 pips, the
+54.8 armour, the 9 pips, the +4 and the 10.2 Energy and the 2.5 are the
catalog's and stay there.

### Beside boards A to F and the Warrior's board B

Board A's point rides the nocked arrow; board B's spark sits at the bow
hand; board C's tells ride the arrow and its tokens the rim; board D's
return comes back to the grip; board E's fletch stands at the quiver
slot, the back shoulder, raised 6 u; board F's vanes stand off the band
at r+2 and beyond. Board G's stance marks share board F's place and
differ in how they sit there: board F's green feathers stand off the
band, board G's bark and weather curve with it. They read apart at
1 px/u by colour and by silhouette, and never meet, because stances
replace each other: there is only ever one mark on the band. The beak
and the seal take board C's rim and the salve the renderer's brass;
none of those places is a band mark's. Against the Warrior's board B,
the band, the streaks and the ring are shared because they are the
renderer's; the marks differ in material, steel plates against bark,
before they differ in shape.

## The nine

Numbers from `catalog/ranger.ts` and `statuses/ranger.ts` at rank 12.
The six stances cast in 0 s on the caster and put a `stance` status
whose id is the skill's bare slug.

### Natural Stride

5 Energy, 12 s recharge, 6.6 s. 33% faster, block 50% of everything,
ends when the bearer gains a hex or an enchantment
(`statuses/ranger.ts:114`). **The hedge and the runner**: three thorns
on one arc at the front, the runner coiled behind while standing and
trailing along `moving` over the renderer's streaks while running.
Escape's shape class (block all and speed), in bark, not vanes: an arc
with thorns and a tendril, against a fan and a wake. A block is the
renderer's guard beat, the pale flare and the float; the hedge holds
still, because `attack-blocked` carries only `targetId`
(`effects.ts:286`) and the block could be another status's. The stance
block tell is cut, as board F decided. The end on a gain arrives as a
`status-expired` in the message of the skill that put the hex or
enchantment on (`reportEnded` after `status-applied`, `effects.ts:1660`,
`endedByGaining` `:2031`), so the end beat has `spentBy` that skill: the
**wither**, hedge and runner dropping to the floor, curling. A swing's
rider sends its own message under its skill, so a rider's hex is
`spentBy` the rider, never `endedBySwing`. A foe's hex, an ally's
enchantment and the Ranger's own Troll Unguent all wither it alike: one
break, no split between hex and enchantment (§ Open points). A gain in a
degeneration, zone or beacon message sets neither field, so that break
is the fade, as are run out, replaced and stripped.

### Serpent's Quickness

5 Energy, 45 s recharge, 27 s. Skills recharge 33% faster; a foe's
damage that lands while the Ranger is below 50% Health removes it
(`:170-180`). **The serpent** along the off-hand flank, head toward
`facing`. It says "quick" and nothing about the 33%: the recharge cut is
an amount and is never drawn, standing or moving. The break is the
server's: its own `cause: "skill"` message under
`ranger.serpents-quickness` (`#logFired`, `simulation.ts:7209`) with one
`status-removed` on the Ranger, a hit only with `removalHits`, read from
`removedIds`. Ours, from that message: the **snap**, the serpent in two
halves, each turned away from the break and slid 1 to 4 u apart, a
bark-lit star at the break, 250 ms, played with the plain fade of the
end beat, never doubled with it. The `status-removed` sets neither end
field, so the end beat itself is the fade. Below half by Bleeding or a
sacrifice: nothing yet. The server reads the 50% only when a foe's
damage lands (`statuses/ranger.ts:170-180`), so the serpent stays whole
until that message, and the client never reads the health bar for it.

### Storm Chaser

10 Energy, 20 s recharge, 17.6 s. 25% faster; each elemental packet
from a foe gives +4 Energy (`:713`). **The runner tipped with a fork**:
coiled with the fork at its tip standing, trailing with the fork
pointing back along it while moving. The runner says "faster", the fork says
"storm". The feed is its own message under `ranger.storm-chaser` with
one `energy-gain` on the Ranger, which hits nobody, so it plays at the
caster (`energyOnly`): the **catch**, drawn only when `frame.energy`.
Storm Chaser's own cast message plays at the caster too (`onCaster`)
with no `energy-gain`; the catch draws nothing there, the take is
board F's ring. A Ranger at full
Energy gains nothing, sends no `energy-gain` (`gainEnergy`,
`effects.ts:784`), so no message and no catch. The foe's elemental hit
itself is not ours to tell: the wire `damage` event carries no damage
type, and burning's ticks are no packet. Never the 4.

### Melandru's Resilience

Elite. 5 Energy, 15 s recharge, 17.6 s. +4 Health and +1 Energy pips
for each condition and hex worn (`:728`). **The roots**, three, gold at
the tips, under the band toward the floor. Screen-down whatever the
facing, so no facing lifts them toward the bar. Hexed and bleeding, the
roots are unchanged: the pips are amounts and log nothing, and no look
swells, counts or lights with the body's conditions or `hexed`. The
condition cues and the pips are the renderer's. Nothing ends it early
but a new stance or a strip, and the run-out, the replacement and the
strip all send nothing of their own: the plain fade.

### Dryder's Defenses

5 Energy, 60 s recharge, 9.8 s. Block 75% of everything, +54.8 armour
against elemental (`:809`). **The doubled hedge**: two bark arcs along
the band's front, the outer one shorter, five thorns standing off it,
the thickest guard on the board against Natural Stride's single arc and
three. The elemental armour is an amount and is not drawn. A block is
the guard beat and the hedge holds still, for board F's reason.
Lightning Reflexes' shape class (75% all): five green vanes fanned out
radially against five bark thorns on a doubled arc lying along the
band. Same place, same job, apart by colour and by the arc. The
run-out is the fade.

### Storm's Embrace

No attribute. 5 Energy, 30 s recharge, 10 s. 25% faster, renewed by
elemental damage taken (`:901`). **The cloud and the runner**: the
storm-grey cloud along the band's back, the runner coiled in it
standing and trailing out through it while moving. Embrace: the storm
held close round the back, against Storm Chaser's fork chasing it out
at the tip. The renew sends no event: the server resets the time in
place (`#renew`, `status.ts:4148`), so the frame's `startedAt` moves to
now, and the take ring keyed on `startedAt` replays. **The renew is the
take again**, as a recast is, and the frame cannot tell the two apart.
No look on `renewedAt` and nothing read from damage events. The run-out
is the fade.

### Troll Unguent

5 Energy, 3 s cast, 10 s recharge. Regeneration for 13 s, an
enchantment, 9 pips (`statuses/ranger.ts:107`). Not a stance. **The
cast** is the take: the renderer's cast bar and glow, and at the cast
hook's `hand` the clay **pot**, the green salve rising to its lip with
`progress`. A long self cast and an interrupt target: `stopped` draws
nothing, the pot simply gone with the bar; the interrupt's float and
the foe's swing are the renderer's and the interrupter's board's.
**The worn**: the salve's three dabs on the renderer's brass ring, no
band. The 9 pips are an amount and the renderer's. Run out or stripped
(`status-removed`): the plain 300 ms fade of the salve with the brass.
Cast under Natural Stride, the Unguent's own enchantment breaks the
stance: the wither, `spentBy: ranger.troll-unguent`.

### Scavenger's Focus

Elite. 5 Energy, 12 s recharge, 10 s. A `skill-effect`: a hit on a foe
with a condition gives +10.2 Energy (`statuses/ranger.ts:828`). **The
set and the beak**: a 0 s self skill, no bar, no band, the set closing
onto the rim and the beak there. The feed is the rider's own message
under `ranger.scavengers-focus` (`fired.push`, `weapon-attack.ts:1048`,
only when it has events) with one `energy-gain` on the Ranger, at the
caster (`energyOnly`): the **peck**, drawn only when `frame.energy`.
The 0 s self cast's own message plays at the caster too (`onCaster`)
with no `energy-gain`; the peck draws nothing there, the set is the
cast's. A hit on a clean
foe, a miss, a block, a pet's hit, or the Ranger at full Energy: no
`energy-gain`, no message, nothing of ours, only the renderer's landing
and float. The art never reads the foe's conditions. Never the 10.2.
The run-out is the fade.

### Archer's Signet

Elite, Expertise. No Energy, 1 s cast, 12 s recharge, 19.4 s. A
`skill-effect`: with a bow, conditions the Ranger inflicts last 2.5
times as long (`statuses/ranger.ts:894`). Not a stance, so no band and
no vane. **The cast** is the take: the renderer's cast bar and glow, and
at the hand the **seal**, its gold rim closing round with `progress`,
the bow on its face at the end. `stopped` draws nothing; the release
fades in 0.15 s. **The worn**: the seal on the body's rim at the
off-hand side, slid off the rim's top. The longer conditions
(`conditionDurationScale`) are an amount: no condition's `endsAt` is
ever compared. Nothing ends it early, so its only end is the plain
300 ms fade.

## Reads apart

- **The nine from each other.** At 1 px/u, nine Rangers beside board
  F's Escape, the three movers running: a hedge, a hedge with a runner,
  a doubled hedge, a serpent, roots, a runner with a fork, a cloud with
  a runner, the salve on the brass, the beak and the seal inside the
  body's edge. Each is a silhouette: an arc in front, a tendril or a
  cloud behind, a snake at the flank, roots below, or nothing on the
  band at all.
- **Storm Chaser from Storm's Embrace.** Both 1.25 and nothing else on
  the frame but a feed and a renew, so apart by mark only. Standing:
  the fork at the coil's tip against the grey cloud along the back.
  Running: the cloud stays on the band and the fork rides the runner's
  tip. The board shows both states side by side at 1 px/u.
- **Natural Stride from Escape.** Both block all and speed: bark arc
  and tendril against green fan and wake.
- **Dryder's Defenses from Lightning Reflexes.** Both 75% all: five
  bark thorns on a doubled arc lying along the band against five green
  vanes standing out radially.
- **Scavenger's Focus from Archer's Signet.** Two rim tokens, often on
  one rim: the beak is a hook at the front, the seal a disc at the
  off-hand side, both inside the body's edge. Apart by shape and by
  place.
- **From boards A to F.** Nothing of board G rides an arrow or stands at
  the quiver slot. Against board F, the same band, streaks and ring;
  vanes stand off, bark lies along.
- **From the Warrior's stances.** Same band, same streaks, same ring;
  bark and weather against steel plates.
- **From the band, the brass and the streaks.** All three are the
  renderer's and steel-pale or brass. Every mark is bark, olive, grey or
  salve green, and either curves on the band with a dark edge or sits
  on the brass as dabs, so none is mistaken for a thicker band, a
  second brass ring or a fourth streak.

## The stack

Stances replace each other (`stance` is in `EXCLUSIVE_CATEGORIES`,
`status.ts:97`), so there is never more than one mark on the band, and
the renderer draws one band (`body-rings.ts`). The stack that matters
is a board G stance plus Troll Unguent plus both rim tokens plus a
board E preparation: the rim tokens at r-4.5..r-0.5, the band at
r+1.25, the stance mark from r+2, the salve on the brass at r+3.25, the
fletch at the quiver slot (0.55 r back of centre, raised 6 u).

The board's stack panel draws two Rangers wearing all of it. On the
left, Storm's Embrace running straight down the screen with Read the
Wind's fletch: the runner and the cloud lie on the band's back, below
the slot's fletch, and the rim tokens sit under it all. On the right,
Dryder's Defenses facing right with Barbed Arrows: the hedge in front,
the salve, the beak, the seal and the fletch each in its own place. No
smear. The beak and the seal sit inside the body's edge and clear the
band's marks (r+2 out) and the slot at every facing; the salve rides
the brass at the bow-hand side, away from the slot at the back
shoulder.

**The bar line is the one to watch.** The runner is the longest mark,
and it points along the band's back, so a Ranger running straight down
the screen puts it up toward the health bar. So it is 4 u: from r+2
it reaches r+6, and its curl r+6.8. Storm Chaser's fork points back
along the runner from its tip, not on out, so it adds nothing; the
catch's star at the tip is 1.8 u, to about r+7.8, and its fork strikes
from beside, at the tip's height. Standing, the coil reaches about
r+5.2. The roots point screen-down and never come near; the hedge's
thorns reach about r+5.2, the doubled hedge's about r+6.8. Nothing
reaches r+8.

## Floors

- **Heavenly ground `#e8dfc8`**, the risk for the band, not the marks:
  the bark is the darkest thing on the stone and reads first, edged
  darker still. The salve and the serpent's olive sit off the pale
  floor; the storm-white fork holds on its blue edge.
- **Wet sand `#878472`**, the risk for the bark: brown on grey-brown.
  It holds on its dark edge and the lit thorns, and the pale band under
  it frames every arc. The cloud's grey is darker than the sand; the
  gold root tips and the seal show.
- **Training Ground grass `#353926`**: the bark is warmer and lighter
  than the grass and holds; the olive serpent is the one green on the
  board and holds on its dark edge and the band under it. The fork and
  the Energy beads glow.
- **The hall `#3a3834`**: the band glows, the bark sits warm on pale
  steel, the cloud reads as a soft grey on the band's back, the gold
  tips and the seal show as gold. The bark's dark edge vanishes into
  the floor and is not needed here.

## Reduced motion

The take ring and the set ring are cut, as board F's take is. The
wither is one frame held 300 ms, the mark halfway down. The snap holds
its two halves apart. The catch and the peck hold their beads midway.
The runner keeps its two states, because they key on `moving`,
not on time. The renderer draws no streaks under reduced motion
already. Nothing shakes.

## For the renderer

Checked against `origin/main` f147430afd on 2026-12-20:
`packages/game-core/src/skills/status.ts`, `statuses/ranger.ts`,
`catalog/ranger.ts`, `effects.ts`, `weapon-attack.ts`,
`match/simulation.ts`, `packages/game-session/src/wire.ts`, and
`apps/web/src/render/combat-feedback.ts`, `cast-beats.ts`,
`skill-signatures.ts`, `guard-beats.ts`, `status-renewals.ts`,
`body-rings.ts`, `status-icons.ts`, `steel-signets.ts`.

- **Every stance is `onBody` for its own status.** Each of the six is
  one `apply-status` on the caster whose status id is the skill's slug,
  so `onBodyOf` (`skill-signatures.ts:827`, through `ownStatusesOf`,
  `:781`) maps each to its skill with no new plumbing. The marks are
  `paintOver`, from r+2 on the band (`STANCE_BAND_OFFSET`,
  `body-rings.ts:69`), over the body and under its bars. The band, the
  streaks (`stanceStreak`, `:232`), the brass ring (`:71`), the cast
  glow and the guard beat stay the renderer's and are not repainted.
- **Troll Unguent is `cast` plus `onBody` for `regeneration`.**
  `ownStatusesOf` maps `regeneration` to `ranger.troll-unguent`. The
  cast hook draws the pot at `CastFrame.hand` (`:117`) with
  `beat.progress`, nothing for `stopped`, the 0.15 s `released` fade.
  The salve draws on the brass ring at r+3.25 (`ENCHANT_RING_OFFSET`),
  an enchantment's place, not the band.
- **Scavenger's Focus and Archer's Signet are `onBody` on the rim.**
  Both are `skill-effect`s: no band, no brass. Board C's rule,
  r-4.5..r-0.5 with the rim's top kept free (`steel-signets.ts:5-6`,
  `:15`), as `steel-signets.ts` places its tokens. Scavenger's take is
  the set ring keyed on `startedAt`; Archer's take is its `cast` hook,
  as Troll Unguent's.
- **The runner keys on `moving`** (`OnBodyFrame.moving`, `:514`):
  trailing along it while set, coiled behind `facing` (`:519`) while
  `undefined`. The hedge, the serpent, the cloud, the beak and the seal
  key on `facing`; the roots on nothing. The take ring keys on
  `startedAt` (`:523`), 150 ms, and is board F's ring; share it. No
  amount drives a look.
- **The ends are the `end` beat** (`OnBodyEnd`, `:623`). For Natural
  Stride, with `spentBy` (`:572`) set, the wither, 250 ms; `SpentEnds`
  (`guard-beats.ts:149`) hands it to the frame from the gaining skill's
  message, a swing's rider included, since the rider has its own
  message under its skill; `endedBySwing` (`:578`) is not read. `hexed` (`:580`) at the end
  frame is not proof a hex was the cause, and `spentBy` is a skill id,
  so the wither does not split hex from enchantment. Every other end,
  and Natural Stride's run-out, replacement, strip or a gain in a
  degeneration, zone or beacon message, sets neither field: the 300 ms
  fade.
- **Serpent's Quickness's break is an `impact` with `removalHits`.**
  The trigger message (`#logFired`, `simulation.ts:7209`) has
  `cause: "skill"`, `skillId: ranger.serpents-quickness`, and one
  `status-removed` on the Ranger. `removalHits` (`skill-signatures.ts:490`,
  `combat-feedback.ts:453`) makes the Ranger a hit, read from
  `removedIds` (`skill-signatures.ts:314`). The snap plays from that hit
  alongside the end beat's fade, once.
- **The feeds are `impact`s with `energyOnly`.** Storm Chaser's trigger
  and Scavenger's Focus's rider (`weapon-attack.ts:1048`) each send their
  own message with one `energy-gain` on the Ranger, which the wire
  passes as its own kind. `energyOnly` (`skill-signatures.ts:472`) lets
  it play at the caster (`playsAtCaster`, `combat-feedback.ts:214`).
  `playsAtCaster` is also true for the stance's or the self skill's own
  cast message (`onCaster`, `combat-feedback.ts:498`), so the catch and
  the peck key on `frame.energy` (`skill-signatures.ts:371`) and draw
  nothing when it is `false`. The catch and the
  peck draw at the Ranger, inside its own `bounds`, so no
  `casterBounds`. At most one Storm Chaser answer is pending at a time
  (`recordDamageFromFoe`, `status.ts:3496`); full Energy sends no
  `energy-gain` (`gainEnergy`, `effects.ts:784`) and so nothing. Never
  the 4 or the 10.2.
- **Storm's Embrace's renew is the take ring.** `#renew`
  (`status.ts:4148`, from `recordElementalDamage`, `:3415`) resets the
  remaining time in place with no event; the frame's `startedAt`
  (`endsAt - durationSeconds`, `arena-scene.ts:6225`) moves to now, and
  the ring keyed on it replays. `renewedAt` (`skill-signatures.ts:566`)
  is set only when `endsAt` jumps 1 s or more (`RENEWED_BY`,
  `status-renewals.ts:13`), so a look on it would miss a renew under
  1 s after the last; it is not used, and nothing is inferred from
  damage events.
- **The stance block tell is cut.** `attack-blocked` carries only
  `targetId` (`effects.ts:286`); the guard beat (`frame.guardBeat`,
  `skill-signatures.ts:530`) stays the renderer's and the hedges hold
  still, as board F decided on #5519.
- **Cut, with the reason:** the 33%, 25% (the stride is `moving`);
  Serpent's recharge cut, Melandru's pips, Dryder's armour, Troll
  Unguent's 9 pips and Archer's longer conditions
  (`conditionDurationScale`, `effects.ts:1556`): amounts with no event;
  any look on the foe's elemental hit (the wire `damage` event carries
  no damage type, `wire.ts:358-365`); any look before Serpent's
  `status-removed`; the block tell (above). No beat needs a field the
  client lacks; no wire field is asked for.
- **Nothing in the bar changes.** The stance icon is the pentagon plate
  (`status-icons.ts:8`); the marks are on the body only.
- **Board F's vocab header.** `steel-footwork-vocab.mjs` said the band's
  top "stays free: it is Arcane's", against board F's doc. This study's
  PR changes that line to match the doc: the band's top is not kept
  free.
- Reduced motion: the take and set rings are cut, the wither and the
  snap are one frame held 300 ms, the catch and the peck hold their
  beads, the runner's two states stay.

## Out of scope

Boards A to F and their slices (issues 5464, 5472, 5474, 5488, 5491,
5499, 5500, 5506, 5508, 5516, 5517, 5519, 5532 and 5533). Poison Tip
Signet and the poison, fire and gas arrows (board H); traps (board I);
the rituals (boards J, K and L); the Beast Mastery stances (board O);
Antidote Signet (open point below); the Warrior's stances; the
renderer's stance band, brass ring, speed streaks, cast glow, guard
beats, condition cues and floats; sound; mechanics; game code.

## Open points for the architect

- **One break:** Natural Stride's end tells a hex from an enchantment,
  or not. The board recommends not: one wither for any gain, since
  `spentBy` is a skill id and `hexed` at the end frame is not proof the
  hex was the cause. Serpent's Quickness's snap is a separate look only
  because it is a separate message; it never doubles the fade.
- **The renew is the take replay:** Storm's Embrace's renew is the take
  ring replaying from the moved `startedAt` (drawn), or a look on
  `renewedAt`, which misses any renew under 1 s after the last. Never
  both. The board recommends the replay.
- **Melandru's Resilience, the count cut:** no look swells, counts or
  lights with the conditions and hexes worn; the roots are the worn mark
  only. The board recommends cut.
- **Antidote Signet to board H:** the no-attribute self cleanse of
  poison, disease and blind (`catalog/ranger.ts:2253`) is not drawn
  here. The board recommends board H, beside the poison it cures.
