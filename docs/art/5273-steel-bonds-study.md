# The calls and the bonds: signature study (Ranger slice, board O)

Part of #5273. Board O of the Ranger's line: the ten Beast Mastery
shouts and stances. Five shouts on the pet (Call of Haste, Call of
Protection, Symbiotic Bond, Otyugh's Cry, Predatory Bond), one elite
shout at a foe (Strike as One) and four stances on the Ranger (Run as
One, Heket's Rampage, Tiger's Fury, Bestial Fury). The board is
[`5273-steel-bonds-study.png`](5273-steel-bonds-study.png), drawn by
`scripts/assets/5273-steel-bonds-study.mjs` from
`scripts/assets/steel-bond-vocab.mjs`. That vocabulary stacks on board
N's `steel-strike-vocab.mjs`, through it on boards M, L and A to K,
down to `steel-study-vocab.mjs`, and borrows C2's `steel-signet-vocab.mjs`
(the bark, the renderer's ring and chevron) by name. The doc is the
reasoning and the renderer notes.

**This board is the other side of boards M and N.** Those drew the pet's
blows on the foe; this one draws what passes between the Ranger and the
pet, and what the Ranger wears when the beast gets into them. It borrows
board L's shout language whole
([`5273-steel-shouts-study.md`](5273-steel-shouts-study.md), lines
154-187: the bark, the plate's once-per-body rule, the moving read),
re-checks the stance languages of boards B, F, G and K
([`5273-steel-stances-study.md`](5273-steel-stances-study.md),
[`5273-steel-footwork-study.md`](5273-steel-footwork-study.md),
[`5273-steel-wild-study.md`](5273-steel-wild-study.md),
[`5273-steel-footing-study.md`](5273-steel-footing-study.md)) and reads
apart from boards M and N's tawny
([`5273-steel-pounces-study.md`](5273-steel-pounces-study.md),
[`5273-steel-strikes-study.md`](5273-steel-strikes-study.md)). It adds
**one idea across all ten, confirmed from the issue: the Ranger calls
and the beast answers.** A shout is the Ranger's voice landing on the
pet: the call, C2's bark in the family's tawny on the renderer's shout
ring, then the collar worn at the pet's neck. A stance is the Ranger's
body taking on the beast: paw prints or claw rakes on the renderer's
stance band. Everything is tawny and every shape is one the family
already owns (a paw, a claw, a fang, a drop). It is neutral: both sides
see the same. Nothing is drawn between the two bodies.

The ten are every `type: "shout"` and `type: "stance"` skill in
`catalog/ranger.ts` with `attributeId: "ranger.beast-mastery"`. Board
N's count holds on `origin/main` `efc4a05555`: of the file's 40 Beast
Mastery skills, 8 rituals (L), Viper's Nest (I), 7 pounces (M), 7
strikes (N), 10 here, 7 for P. The five pet shouts are `target:
"living-companion"`, `activationSeconds: 0`, and each is one
`apply-status` on the pet. Strike as One is `target: "single-enemy"`
with three effects. The four stances are `target: "self"`. None is
signed in `apps/web/src/render/signatures/ranger.ts`.

| Skill                 | Catalog (`ranger.ts`)                                                                                                                                              | What the frame carries                                                                                                                                                                                                       |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Call of Haste         | `:1084`; 10e, 25 s; shout on the pet; `call-of-haste` 30 s: moves x1.25, attacks x0.75 (`statuses/ranger.ts:211`)                                                  | `skill-used` on the pet, `status-applied` on the pet: the pet is `hits[0]`, `targeted`, `marked` (`pet-calls.test.ts:130`)                                                                                                   |
| Call of Protection    | `:1111`; 5e, 90 s; shout on the pet; `call-of-protection` 120 s: 17 less from each blow (`:217`)                                                                   | the same shape (`pet-calls.test.ts:22`); the reduction is an amount in the foe's damage event                                                                                                                                |
| Symbiotic Bond        | `:1140`; 10e, 55 s; shout on the pet; `symbiotic-bond` 264 s: +3 pips, half of physical damage to the Ranger (`:223`)                                              | the same shape (`pet-calls.test.ts:196`); the redirect is a second `damage` event in the foe's message, on the Ranger                                                                                                        |
| Otyugh's Cry          | `:4345`; 5e, 30 s; shout on the pet; `otyughs-cry` 13 s: +24 armor, unblockable (`:554`)                                                                           | the same shape (`pets-2.test.ts:19`); nothing for a block that did not happen                                                                                                                                                |
| Predatory Bond        | `:4372`; 10e, 30 s; shout on the pet; `predatory-bond` 17 s: each pet hit heals the owner 25, under `skillId: "ranger.predatory-bond"` (`:562-570`)                | the cast as above; then, per pet hit, a message under the bond's skill id with `heal` on the Ranger: `hits[0]` the Ranger, `healed` (`pets-2.test.ts:157-179`)                                                               |
| Strike as One (elite) | `:4947`; 10e, 20 s; shout at a foe; `caster-gains-status strike-as-one` (`:618`), `companion-gains-status strike-as-one-pet` (`:632`), `companion-steps-to-target` | `skill-used` on the foe (`targeted`); `casterApplied` has `strike-as-one`; `status-applied` on the pet: a hit, not `marked`; a `companion-stepped` event the frame does not read (`mechanics-touch-strikes.test.ts:143-160`) |
| Run as One            | `:4496`; 5e, 15 s; stance; `apply-status run-as-one` 13 s and `companion-gains-status run-as-one`, one id (`:581`)                                                 | `skill-used` on self; `casterApplied` has `run-as-one`; `status-applied` on the pet, which is then `onBody`-able through the Ranger's own id (`pets-2.test.ts:278`)                                                          |
| Heket's Rampage       | `:4637`; 5e, 10 s; stance; `hekets-rampage`: attacks x0.67, `endsWhenBearerUsesAttackSkill` (`:587`, `status.ts:4715`)                                             | `skill-used` on self, `casterApplied`; its end is the status leaving `actor.statuses` (`axe-and-stance-staples.test.ts:322`)                                                                                                 |
| Tiger's Fury          | `:5890`; 10e, 10 s; stance; `tigers-fury`: attacks x0.75 (`:774`); `disable-own-skills` 5 s                                                                        | `skill-used`, `casterApplied`, and `skill-disabled` events the skill bar's lock layer reads (`combat-feedback.ts:84`, `:705`)                                                                                                |
| Bestial Fury          | `:6223`; the same under a second id, `bestial-fury` (`:822`)                                                                                                       | the same                                                                                                                                                                                                                     |

GW1 (the vendored corpus, `packages/game-data`): Call of Haste "25%
faster attack speed and moves 25% faster"
(`normalized/ranger.call-of-haste.json`); Call of Protection "5...20
base damage reduction" (`ranger.call-of-protection.json`); Symbiotic
Bond "+1...3 health regeneration, and half of any physical damage ...
redirected to you" (`ranger.symbiotic-bond.json`); Otyugh's Cry "+24
armor and cannot be blocked" (`raw/gw-skilldata/skilldesc-en.json:2576`);
Predatory Bond "attacks 25% faster and heals you for 1...31 Health with
each successful attack" (`:4490`); Strike as One "instantly moves to
your target and causes Bleeding ... The next time you hit with an
attack, target foe is Crippled" (`:5342`); Run as One "you and your pet
run 25% faster" (`:3014`); Heket's Rampage "attack 33% faster. This
stance ends if you use an attack skill" (`:6500`); Tiger's Fury and
Bestial Fury "All your non-attack skills are disabled for 5 seconds ...
you attack 25% faster" (`:2618`, `:4562`). Where the game diverges the
art follows the game: Predatory Bond here heals and does not quicken
(`statuses/ranger.ts:562-575`), so its collar says "the beast feeds you"
and nothing about speed.

## Family language

**The Ranger calls and the beast answers.** Two kinds of beat, both in
board M's tawny (`#ec9446`, lit `#ffd59e`, dark `#4e2a10`), the elite
rim `POUNCE.elite`.

**The shouts, the call then the collar.**

- **The call** (impact, at the Ranger): C2's bark in tawny. A short arc
  3.2 u thick with a dark outline and a lit leading edge, riding the
  renderer's shout ring (`shoutedFrom`, r+2 growing 40 u over 300 ms)
  on its front toward the body the shout named, `hits[0].at` against
  `shoutedFrom.at`, leaving with the ring. For Strike as One it points
  at the foe and carries the gold hairline inside. It is the ring's, in
  the air: board L's bark runs out to r+42 the same way, and the r+8 rule
  is a body-mark rule.
- **The collar** (onBody, on the pet): a tawny band 2.2 u thick across
  the pet's neck, between the body's and the head's ellipses (6.6 u
  forward of the feet, 8.4 u up to 0.8 u down), lit on its top end. Worn
  for the status's length, fading in and out over 300 ms as every
  onBody look does. 6.6 u forward and 8.4 u up is 10.7 u from the pet's
  centre: inside its r+8 = 18 u and under its bar at r+12.
- **The pendant** (part of the collar): one per call worn, 3.2 u tall,
  hung from the collar at the throat and strung aft along the belly,
  3.6 u apart, below the legs: the spur (Call of Haste), the plate
  (Call of Protection), the link (Symbiotic Bond), the fang (Otyugh's
  Cry), the drop (Predatory Bond). Each is a shape the family already
  owns. A study-zoom read: at 1 px/u the collar alone says "under a
  call" and the status icon (a hexagon, `status-icons.ts:9`) says which.
- **The feed** (impact, at the Ranger): Predatory Bond's payoff. The
  drop glyph, 6 u, rising from 4 u over the feet to 11 u over 400 ms and
  fading, under the renderer's green float. Keyed on `hits[0].healed`.

**The stances, on the renderer's band.** The band is the renderer's
(`body-rings.ts:69`, r+0.5 to r+2, `STANCE_COLOUR` `#dfe7f1` at 0.85);
the streaks behind a moving body in a stance are the renderer's too.

- **The prints** (onBody): Run as One. At the band's back, away from the
  facing. Moving, two paw prints 4.6 u long at r+4.6, 3.2 u either side
  of the line of travel, toes lit; standing, one print 4 u long flat
  behind the facing at r+4.2. The far edge of a moving print is r+6.9.
  Board L's moving read: a state at body scale, never the 25%. The pet
  wears the same on its own band, at its own radius.
- **The rakes** (onBody): the three fury stances. Claw rakes 1.6 u
  thick on the band's front, from r+2.2 to r+6.8, lit on their outer
  half. Heket's Rampage: three parallel rakes 0.34 rad apart. Tiger's
  Fury and Bestial Fury: two rakes crossed at r+4.5, one look for the
  twins. Parallel is the rampage, crossed is the fury; at 1 px/u both
  say "tawny claws at the front: a beast stance".
- **The fang** (onBody): Strike as One waiting on the Ranger. One tawny
  hooked tooth standing on the rim's front toward the facing, 4 u wide
  at the base, r+1.5 to r+6.5, gold-rimmed on its leading edge. A shout,
  not a stance, so it stacks with any of the four.

**The shared beats.**

- **The cast of a pet shout** is one look for the five: the renderer's
  ring and chevron, the call toward the pet, the collar fading in. The
  pendant that appears is the one thing that differs.
- **The ends**: C2's 300 ms fade for a status that runs out, is
  stripped, or (Heket's) is ended by an attack skill. No break: board L's
  break read a spent count; Heket's end is read from the attack skill the
  player chose, whose cast art is the read.
- **The thread: none.** The call's direction is the thread. A drawn line
  from Ranger to pet would run up to 350 u (`AREA_EARSHOT`), cross other
  bodies' bands, and carry nothing the call does not. Board M cut the
  thread for pet attacks because the Ranger was not in the message; here
  the Ranger is the caster and the thread is still cut, on purpose.

**The stacking rule.** The five calls stack on one pet (shouts are not
stances) and board L's rule holds: the collar is drawn **once per
body**, by the look whose `statusId` is the first call id in
`OnBodyFrame.worn`, sorted by status id (`arena-scene.ts:6205`). That
look also hangs every call's pendant, in sorted order: `call-of-haste`,
`call-of-protection`, `otyughs-cry`, `predatory-bond`, `symbiotic-bond`.
Five is the worst case (row 0's second panel, row 11's stack): one
collar, five pendants, all inside r+8. On the Ranger, one stance at a
time (the server replaces a stance with a stance), plus the fang.

### Beside boards A to N

- **Board L (the Warrior's shouts)**: the call is L's bark in tawny,
  same place on the ring, same 300 ms; the collar takes the plate's job
  (worn for the status's length, once per body) and moves it to the pet.
  A shouter never wears a pet shout, and a plate never goes on a pet.
- **Boards B and K (the Warrior's stances)**: B's Tiger Stance wears
  steel claw teeth standing off the band; our rakes lie along it, tawny.
  K's footing marks are the Warrior's and never tawny.
- **Boards F and G (the Ranger's stances)**: F's Zojun's Haste wears
  steel vanes at the band's back, Escape and Dodge their wakes; our
  prints are round tawny paws where those are straight pale vanes. G
  marks the body and the ground (the hedge, the runner, the salve),
  never the band's front or back.
- **Boards M and N**: their tawny is on the foe and means a blow
  landed; ours is on our side, on the pet's neck, the Ranger's rim or
  the Ranger's ring, and means a bond.

## The ten

### Call of Haste

10 Energy, 25 s; the pet moves and attacks a quarter faster for 30 s
(`catalog/ranger.ts:1084`, `statuses/ranger.ts:211`,
`pet-calls.test.ts:130`). **The cast**: the call toward the pet, the
collar fading in with the spur. **Standing**: the collar with the spur,
from `actor.statuses` on the pet (creatures ride the same
`playerSnapshot` as players, `wire.ts:780`, and `drawOnBody` runs for
every actor after `drawCreature`, `arena-scene.ts:6075`, `:6139`). The
speed is an amount: no streaks (those are the band's and a shout is no
stance), no trail; a moving pet looks like a standing one. **The other
read**: the pet's attacks are boards M and N's, unchanged. **The edge**:
no pet and the server refuses the shout before any message
(`no-companion`, `activation.ts:315`; `pets.test.ts:342`): no ring, no
call, nothing of ours.

### Call of Protection

5 Energy, 90 s; the pet takes 17 less from each blow for 120 s
(`:1111`, `statuses/ranger.ts:217`, `pet-calls.test.ts:22`). **The
cast**: as every pet shout, the plate pendant. **At work**: a foe's
blow on the pet carries the reduction folded into its damage amount; the
renderer's float; nothing of ours flashes. **Recast while worn** (the
common case: 90 s recharge, 120 s status): `status-applied` goes out
again, the call plays again, the collar is already there: no second
collar, no flash. **The edge**: the call rides to r+42 as the ring's;
the collar never passes r+8.

### Symbiotic Bond

10 Energy, 55 s; +3 pips on the pet and half of the physical damage it
takes goes to the Ranger, 264 s (`:1140`, `statuses/ranger.ts:223`,
`pet-calls.test.ts:196`). **The cast**: the link pendant. **The
redirect**: a foe's physical blow on the pet becomes two `damage` events
in the foe's message, one on each body; both floats are the renderer's
and nothing of ours joins them: the Ranger's float on a body no foe
swings at is the read. **The regeneration**: an amount; the bar climbs.
**The edge**: a dead pet; the server refuses as `invalid-target-dead`
(`activation.ts:256-268`, `pet-calls.test.ts:143`); the collar went with
the statuses when the body died and a revived pet gets none back.

### Otyugh's Cry

5 Energy, 30 s; +24 armor and unblockable attacks for 13 s (`:4345`,
`statuses/ranger.ts:554`, `pets-2.test.ts:19`). **The cast**: the fang
pendant, the one that points. **Unblockable at work**: a guarding foe is
hit anyway; there is no event for a block that did not happen, so board
M or N's landing plays and nothing else. **The armor**: an amount.
**The edge, stacking**: on a pet under Call of Haste, one collar (painted
by `call-of-haste`, the first sorted id), two pendants, the spur then the
fang.

### Predatory Bond

10 Energy, 30 s; for 17 s each of the pet's hits heals the Ranger 25
(`:4372`, `statuses/ranger.ts:562-575`, `pets-2.test.ts:157-179`). The
one pet shout with a second beat of ours. **The cast**: the drop
pendant. **The payoff**: each pet hit runs the status's `onAttackHit`
rider (`weapon-attack.ts:1030`), whose events go out in a message under
`skillId: "ranger.predatory-bond"` with `heal` on the owner: the frame's
`hits[0]` is the Ranger with `healed`. Impact at the Ranger: the feed,
400 ms, under the renderer's green float. **Two messages a frame
apart**: the pet's landing (M or N's) and the heal (this skill's id);
the impact hook tells them apart by the hit, `healed` against `applied
predatory-bond`, with no timing read. **The edge**: the feed climbs 4 to
11 u over the feet, inside r+8 and under the float.

### Strike as One (elite)

10 Energy, 20 s; at a foe: the pet steps to it and bleeds with its next
attack; the Ranger's next hit cripples (`:4947`, `statuses/ranger.ts:618-644`,
`mechanics-touch-strikes.test.ts:143-160`). **The cast**: `skill-used`
on the foe, `caster-gains-status strike-as-one` (`casterApplied`, no
hit), `companion-gains-status strike-as-one-pet` (`status-applied` on
the pet: a hit, but not `marked`, below), `companion-steps-to-target` (a
`companion-stepped` event, `wire.ts:441`, which the frame does not read:
`ImpactFrame.step` is the caster's own shadow step,
`combat-feedback.ts:433-435`). The call rides the ring toward the foe
with the gold hairline; the fang fades in on the Ranger. The foe gets no
chevron (not the caster's team, `shout-marks.ts:81`). **Standing**: the
fang on the Ranger from `onBody` (`caster-gains-status` is in
`ownStatusesOf`, `skill-signatures.ts:818`). The pet stands at the foe:
the step is its position changing, the renderer's walk. The pet's status
`strike-as-one-pet` is **not** in `ownStatusesOf`
(`companion-gains-status` is skipped, `:815-819`), so no `onBody` can
reach it today: a gap, named below. **The payoff**: the Ranger's next
hit runs the status's rider and the Crippled goes out under
`skillId: "ranger.strike-as-one"` (`statuses/ranger.ts:626`): `hits[0]`
the foe with `applied` crippled, and board N's hobble, A's barb's dust
with no shaft, plays behind its feet; the fang leaves with the status.
**The edge**: the pet's half. Its next plain blow lands in its own
weapon message (the renderer's swing arc and float) and the Bleeding
rides out in a second message under `skillId: "ranger.strike-as-one"`
(`:641`), caster the pet, `hits[0]` the foe with `applied` bleeding: the
impact hook sees it and draws nothing; the renderer's drop cue follows.
No mark says "as one": two messages on two bodies, kept so.

### Run as One

5 Energy, 15 s; the Ranger and the pet run a quarter faster for 13 s
(`:4496`, `statuses/ranger.ts:581`, `pets-2.test.ts:278`). **The cast**:
a stance: `skill-used` on self, `apply-status run-as-one` on the Ranger
and `companion-gains-status run-as-one` on the pet, the same status id.
No ring, no chevron, no call. The renderer's band appears on both
(`body-rings.ts:34`, the status's category is `stance`); the prints fade
in at each band's back, one short print while each stands. **Both
running**: the renderer's streaks, and over them two long lit prints
behind each body. **The other read**: `run-as-one` on the pet is the
Ranger's own status id, so `ON_BODY_SKILL` (`skill-signatures.ts:841`)
maps it to Run as One and `drawOnBody` paints it on the pet without any
gap; each body reads its own `moving`. **The edge**: no pet; the stance
is target self and is never refused for want of a beast; the Ranger
wears the band and the prints alone.

### Heket's Rampage

5 Energy, 10 s; attacks a third faster, ends when an attack skill
starts (`:4637`, `statuses/ranger.ts:587`, `status.ts:4715`,
`axe-and-stance-staples.test.ts:322`). **The cast**: the band and three
parallel rakes fading in at the front. **Worn**: plain attacks keep it;
the rakes turn with `OnBodyFrame.facing`. **The end**: an attack skill's
activation removes the status; the client sees it gone from
`actor.statuses` and band and rakes fade together over 300 ms. No break.
**The edge**: the rakes reach r+6.8, a hair inside the kit's `REACH`;
three rakes span 0.75 rad of the front.

### Tiger's Fury

10 Energy, 10 s; attacks a quarter faster, non-attack skills disabled
5 s (`:5890`, `statuses/ranger.ts:774`). **The cast**: `skill-used` on
self, `apply-status tigers-fury`, and `disable-own-skills`, which sends
`skill-disabled` events (`combat-feedback.ts:84`) for the skill bar's
lock layer (`:705`). On the scene: the band and the crossed rakes. The
lock is UI, not scene art; the study adds nothing on the body for it.
**Worn**: the X at the front, facing with the body. **The lock lifts**
at 5 s with no event (the client times it from the events it got); the
rakes never showed it, so nothing changes. **The edge**: against the
Warrior's Tiger Stance (board B: steel claw teeth standing off the band),
ours are tawny rakes lying along it, crossed, and the Warrior holds no
bow.

### Bestial Fury

10 Energy, 10 s; the same as Tiger's Fury under a second id (`:6223`,
`statuses/ranger.ts:822`). **One look**, the crossed rakes: telling them
apart on the body would be a shape without a difference in play; the
status icon and the skill bar do it. **The stack across the bond**: a
Ranger in a fury with a pet under two calls, each body with its own
marks, nothing between. **Stance into stance**: `run-as-one` leaves as
`bestial-fury` arrives in one frame; the prints fade as the rakes fade
in, both on the one band, which stays; the prints live at the back and
the rakes at the front, so nothing clashes. **The edge**: a fury with
Strike as One waiting: the fang takes the middle of the front, the X
opens round it, both under r+8.

## Decisions on the open points

- **The ten and the line to P: confirmed.** Every `shout` and `stance`
  in Beast Mastery, exactly ten; the seven for board P are the pet-care
  skills and the three "as One" elites that are not shouts or stances
  (Rampage as One and Heal as One are listed by board N as P's).
- **One idea, the Ranger calls and the beast answers: confirmed**, from
  the issue's starting point. It gave every beat a place (the ring, the
  neck, the band) without a new shape.
- **How each reaches the client: settled above**, from
  `combat-feedback.ts` and `skill-signatures.ts`. A pet shout is one
  message from the Ranger: `skill-used` on the pet and `status-applied`
  on the pet, so the pet is `hits[0]`, `targeted` (`:443-456`) and
  `marked` (`:406-408`, since `onBodyOf` will know the status once the
  skill has an `onBody`). The cast beat is an `impact` hook; the
  standing look an `onBody` hook. There is no `onCaster` hook and none
  is needed: the call is drawn at `shoutedFrom`, which `impact` has.
- **A shout with no pet, or a dead pet: refused.** `no-companion`
  (`activation.ts:315`) or `invalid-target-dead` (`:256-268`) before any
  message; nothing reaches the client but the renderer's refusal. No
  "wasted" case exists for the five.
- **The thread: cut**, for the reasons in Family language. The call's
  direction is the thread; nothing crosses bands; no owner read on the
  client is needed for it.
- **The standing look: on the pet for the five calls, on the Ranger for
  the stances and Strike as One; nothing on the Ranger for a call.** The
  renderer already draws the party window's icons; the collar is the
  in-world read.
- **The pet's body: untouched.** The collar is an over-body mark at the
  neck, as board N's tear is an over-body mark on the rim; it repaints
  nothing and sits where no condition cue goes (the cues are on the
  flanks and behind the feet).
- **The five calls: one cast look, one collar, told apart by pendant up
  close and by icon at range.** Five distinct collars would be five
  shapes at 1 px/u on a 10 u body under a 26 px bar: none would read.
- **Strike as One's step: the renderer's walk.** `companion-stepped`
  exists on the wire (`wire.ts:441`) but `signatureStrikeOf` does not
  read it and `ImpactFrame.step` is the caster's shadow step. Reading
  the pet's jump would need a frame field: named as a client card, not
  designed.
- **Run as One on the pet: no gap.** The same status id on both bodies
  means the Ranger's `onBody` covers the pet through `ON_BODY_SKILL`.
- **Tiger's Fury and Bestial Fury: one look.** Same numbers, same lock,
  two ids: the icon tells them apart.
- **The lock: the bar's, not the body's.** `skill-disabled` is UI; the
  board keeps the stance and the lock apart.
- **Heket's end: a fade, not a break.** Board L's break read a spent
  count on the frame; here the read is the attack skill's own cast.

## Reads apart

At 1 px/u (row 0's fourth panel, row 12's third):

- **The call against board L's bark**: same arc, same place on the
  ring; tawny against steel. A shout is a shout; colour says whose.
- **The collar against L's plate and C2's stitches and pennant**: on the
  pet, at the neck, tawny; those are on the shouter's rim, steel.
- **The prints against F's vanes (Zojun's Haste, Escape, Dodge)**: round
  tawny paws against straight pale vanes, both at the band's back.
- **The rakes against B's teeth (Tiger, Berserker, Frenzy)**: tawny
  strokes lying along the band's front against steel points standing
  off it. Against G's hedge, runner and salve: those are on the body or
  the ground, never on the band.
- **Board O's tawny against boards M and N's**: on our side (the pet's
  neck, the Ranger's rim and ring) against on the foe (the rent, the
  arch). Side and place keep them apart before shape does.
- **Heket's against the furies**: three parallel rakes against two
  crossed. Weak at range, as said; "a beast stance at the front" is the
  range read and the icon the rest.
- **The fang against Otyugh's pendant**: the same tooth shape, but one
  stands on a Ranger's rim with gold and one hangs from a pet's collar.

## What both sides see

Everything on this board is neutral: the call, the collar, the feed,
the prints, the rakes and the fang draw the same for the Ranger's side
and the foe's. A foe sees a Ranger call the beast and sees the collar
on the pet it is fighting, which is the point: Otyugh's Cry's fang on
the collar tells a blocker to stop guarding. Team colour is the
renderer's (the bars, the pet's ears, the body rings) and the study
adds no side-coloured mark.

## The stack

Row 11's fourth panel: a pet under all five calls in Run as One,
running (one collar, five pendants strung along the belly, long prints
on its band behind the renderer's streaks); a Ranger running in Run as
One with Strike as One's fang (the prints at the back, the fang at the
front); a Bleeding, Crippled pet under Symbiotic Bond (the renderer's
drop and dust cues on the flanks and behind the feet; the collar at the
neck, where no cue goes). Every mark inside its own body's r+8; the
pendants reach 8.4 u from the pet's centre at most. Row 10's second
panel is the stack across the bond, a fury on the Ranger and two calls
on the pet, and its fourth the tightest a Ranger can wear: the fang
between the crossed rakes.

## Floors

Row 11: the study floor and the Training Ground, the Isle's wet sand
and the Frozen's snow, the Heavenly marble and the study floor again,
each half a panel. The tawny holds on every floor by saturation and its
dark outline, as boards M and N found; the lit edges carry the read on
the dark floors and the outlines on marble. The collar is the smallest
mark and keeps its read everywhere because it crosses the pet's dark
fur, not the floor. The gold hairlines (the fang, the elite call) are
thin on cream and the tawny shape carries the elite read there. The
prints are the lowest-contrast mark on marble and hold by their
outlines. The renderer's band is faint on snow and is the renderer's.

## Reduced motion

Row 12's fourth panel. Each beat is one held frame: the call at a
third of the ring's age; the feed held mid-rise at the chest; the
collar, the prints, the rakes and the fang are still marks already, the
moving read a state. Nothing travels, opens, closes or pulses, so the
board loses only the ring's 300 ms.

## For the renderer

Hooks per skill id, from what `signatureStrikeOf`
(`combat-feedback.ts:320`) already builds. No wire field, no game-core
change.

- **`ranger.call-of-haste`, `ranger.call-of-protection`,
  `ranger.symbiotic-bond`, `ranger.otyughs-cry`**: `impact`: the call,
  `shoutedFrom` for the ring, toward `hits[0].at` (the pet), 300 ms,
  from `ImpactFrame.age`. `onBody`: the collar, `OnBodyFrame.at` and
  `facing` for the pet's neck, once per body (paint only when
  `statusId` is the first call id in `worn`), with a pendant per call id
  in `worn`, sorted. The pet's facing is the frame's `facing`; the
  neck is 6.6 u forward along it. `tall` is unused: a pet never lies.
- **`ranger.predatory-bond`**: `impact`, keyed by the hit: `hits[0]` has
  `applied` with `predatory-bond` (the cast): the call as above;
  `hits[0].healed > 0` (the rider's message under the bond's id, caster
  the pet): the feed at `hits[0].at`, 400 ms, and no call. `onBody`: the
  collar as above.
- **`ranger.strike-as-one`**: `impact`, keyed by the hit: `casterApplied`
  has `strike-as-one` and `hits[0].targeted` (the cast): the call toward
  the foe with the elite hairline; `hits[0].applied` has `crippled`
  (the Ranger's hit, the rider's message): board N's hobble at
  `hits[0].at`; `hits[0].applied` has `bleeding` (the pet's rider):
  nothing. `onBody` for `strike-as-one`: the fang at `facing`. Nothing
  for `strike-as-one-pet` until the gap below is closed.
- **`ranger.run-as-one`**: `onBody`: the prints at the band's back, from
  `moving` (two lit prints while moving, one while standing), at the
  frame's `radius` (the pet's 10, `creature-shape.ts:74`, or a body's
  14). No `impact`: a stance has nothing to land.
- **`ranger.hekets-rampage`**: `onBody`: three parallel rakes at
  `facing`.
- **`ranger.tigers-fury`, `ranger.bestial-fury`**: `onBody`: two crossed
  rakes at `facing`. Nothing for the lock.
- **Timing**: every onBody look fades in and out over 300 ms with its
  status, as the existing looks do; the call and the feed are the only
  timed beats and both key on `age`.
- **Bounds**: `casterBounds` (#5403) for the call, which is at the
  caster; everything else is at a hit's or a worn body's `at`.
- **Nothing reaches r+8**: the collar's farthest point is 10.7 u from a
  10 u pet's centre; the fang 6.5 u, the rakes 6.8 u and the prints
  6.9 u past a body's edge; the feed 11 u over the feet against a bar at
  r+12 = 26 u. The call is the ring's and the rule does not apply to it.

### Gaps, named

- **The pet's Strike as One status (`strike-as-one-pet`)**:
  `ownStatusesOf` (`skill-signatures.ts:806-838`) walks `apply-status`,
  `maintain-status`, `caster-gains-status` and auras, and skips
  `companion-gains-status`, so `ON_BODY_SKILL` never maps the pet's
  status to the skill and `onBodyOf` returns nothing for it: no `onBody`
  look and no `marked` on the cast's hit. **A developer card, first in
  the slice**: add `companion-gains-status` to the walk (its `statusId`
  is a non-condition), which also makes the cast's pet hit `marked`.
  Run as One is unaffected (same id as the Ranger's `apply-status`).
- **The pet's step**: `companion-stepped` is on the wire (`wire.ts:441`)
  and unread by the frame; the renderer's walk carries it. A client card
  if a jump beat is ever wanted; not designed here.
- **The lock's lift**: no event; the bar times it. Not a gap: the body
  never showed the lock.
- **The redirect's source**: the Ranger's damage from Symbiotic Bond is
  a plain `damage` event in the foe's message with nothing naming the
  bond; a mark would need a field. Cut, and not missed: the float on an
  unswung-at body is the read.

### Slice cut

- **O1, the shouts (six skills)**: one `impact` and one `onBody` per
  skill id, the call, the collar with its pendants, the feed, the fang
  and the hobble borrowed from board N. **After the developer card
  above**, so that Strike as One's pet half is at least `marked` and can
  take an `onBody` later; the five pet shouts need nothing from it.
- **O2, the stances (four skills)**: one `onBody` per skill id, the
  prints and the rakes. No developer card ahead of it: everything it
  draws is on `OnBodyFrame` today, on the pet too.

## Out of scope

Boards A to N and their slices (issues 5464, 5472, 5474, 5488, 5491,
5499, 5500, 5506, 5508, 5516, 5517, 5519, 5532, 5533, 5542, 5557, 5558,
5560, 5567, 5568, 5574, 5576, 5582, 5583, 5584, 5606, 5607, 5609, 5622,
5623, 5624, 5631, 5632, 5634, 5642, 5643, 5656, and N's slice once
filed). Board P's seven: Charm Animal (`:856`), Comfort Animal (`:884`),
Revive Animal (`:1176`), Companionship (`:4407`), Rampage as One
(elite, `:4460`), Heal as One (elite, `:5326`), Feral Aggression
(`:6369`). Also out: the pet's figure, poses and ears, the party
window and its icons, the skill bar's lock layer, the shout ring and
chevron themselves, the stance band and its streaks, the condition cues,
the floats, the death pose, sound, mechanics and game code.
