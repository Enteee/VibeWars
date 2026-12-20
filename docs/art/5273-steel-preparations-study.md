# Marksmanship, Expertise and Wilderness Survival, the preparations: signature study (Ranger slice, board E)

Part of #5273. Board E of the Ranger's bow line: the nine preparations
whose look lives on the Ranger, not on the arrow. Seeking Arrows, Read
the Wind and Rapid Fire (Marksmanship), Glass Arrows, Marksman's Wager,
Expert Focus and Trapper's Focus (Expertise), Barbed Arrows and
Melandru's Arrows (Wilderness Survival). The board is
[`5273-steel-preparations-study.png`](5273-steel-preparations-study.png),
drawn by `scripts/assets/5273-steel-preparations-study.mjs` from
`scripts/assets/steel-preparation-vocab.mjs`. That vocabulary stacks on
board D's `steel-payoff-vocab.mjs`, on board C's, on board A's
`steel-arrow-vocab.mjs` and on the Warrior's `steel-study-vocab.mjs`.
The doc is the reasoning and the renderer notes.

The board takes boards A to D whole: the point on the draw, the smear
in flight, the strike and the standing shaft on the land, the push
([`5273-steel-arrows-study.md`](5273-steel-arrows-study.md)), the pin
([`5273-steel-interrupts-study.md`](5273-steel-interrupts-study.md)),
the arrow that changes
([`5273-steel-volleys-study.md`](5273-steel-volleys-study.md)) and the
plain arrow that pays on the land
([`5273-steel-payoffs-study.md`](5273-steel-payoffs-study.md)). It adds
**one idea across all nine: the Ranger is prepared, not the arrow.** A
preparation is a 1 or 2 s self cast that puts a `preparation` status
on the Ranger, and every later bow shot rides under it. Nothing on the
wire says an arrow in flight is prepared, and the architect cut the
in-flight look on this card, so the look has three places and only
three: the take, the Ranger while the status is worn, and the rider's
own message landing at the foe or at the Ranger's bar. What separates
the nine is the token the Ranger wears, and what the rider's message
really holds: `applied` bleeding, a `damage`, an `energy-gain` or
`energy-loss` on the caster, a status ending. Bonus damage, armor,
speed, swing time and cost are amounts and are never read.

## Family language

Four beats per preparation: the take, the worn, the land, the end. All
nine share the first two shapes and differ in one head.

- **The take** (`cast`). Board B's readied spark at the bow hand, a
  self cast with no attack, growing over the 2 s (1 s for the Wager).
  Over the last third the preparation's own head lights in the spark's
  heart: the token that will sit at the quiver. The spark says "a
  preparation"; the head says which. Elites' sparks carry board A's
  gold rim. The take draws inside the cast hook's `hand`, over the
  renderer's cast glow and bar, and never at the feet, where the
  elite sigil is.
- **The fletch** (`onBody`). A 9 u prepared arrow at the **quiver
  slot**: the back shoulder, opposite the facing at 0.55 of the body's
  radius, raised 6 u, head up and a little right on screen whatever the
  facing. It is the only tell in the world: **the renderer draws no
  preparation ring** (`body-rings.ts` has none), so the fletch sits
  beside the stance and enchantment rings, not on one. The bow is the
  renderer's and carries nothing. Its head is the skill's, and elites
  wear a gold band on the shaft, board A's rim moved to the token:
  - the **eye** (Seeking Arrows): a hollow steel ring for a head;
  - the **wind** (Read the Wind): the plain head with two steel lines
    trailing off the shaft, a still;
  - the **pair** (Rapid Fire): two plain fletches 1.9 u apart;
  - the **glass** (Glass Arrows): a pane for a head, edge white at half
    alpha over an Energy-blue hairline, with a glint;
  - the **wager** (Marksman's Wager): a plain fletch with a blue mote at
    the nock, Steel's one blue;
  - the **bracket** (Expert Focus): the plain head inside two steel
    brackets, a sight with nothing in it;
  - the **stake** (Trapper's Focus): no arrow at all, an iron peg with a
    fletch-green knot and two trap teeth at its foot;
  - the **barb** (Barbed Arrows): two back-swept barbs at the head's
    base;
  - the **leaf** (Melandru's Arrows): the barbed head with the vanes
    grown to two fletch-green leaves.
- **The land** (`impact` under the preparation's id). Only four
  preparations ever land anything, and each lands from its own
  `cause: "skill"` message in the same tick as the arrow's: the
  **hooks**, two back-swept iron hooks standing out of the entry with
  lit tips (Barbed, Melandru's, on `applied` bleeding); the
  **leaf-fall**, three leaves scattering off the entry up and away from
  the flight (Melandru's, on `damage >= 1` beside the bleed); the
  **shatter**, five glass shards off the guard point (Glass Arrows, on
  `applied` bleeding on a blocker); the **focus**, the bracket pair
  twice the size closing on the entry (Expert Focus, on one `damage`).
  The Wager lands at the Ranger: board D's return at the grip, won, or
  the same blue leaving the bow hand, lost.
- **The end.** The **snap**: the fletch broken in two at the slot, the
  halves tilting apart and falling over 300 ms, when Seeking Arrows
  ends because an arrow failed. Run out, stripped by Barrage or Volley,
  or swapped for another preparation: the token just goes, no beat.

The hooks are not board A's barb. Pin Down's ticks sit on the shaft at
the legs and say "snared"; the hooks stand out of the entry wound and
say "it bit". The two never share a body: Pin Down is an attack skill
and its rider is its own message.

### Beside boards A to D

A prepared arrow is still board A's arrow in flight and board A's
strike on the land when an attack skill fired it, or the renderer's
plain shot and gold star when a plain shot did. The rider's land sits
beside that, never over it: the hooks stand out of the same entry the
strike marks, the leaf-fall leaves from it, the focus closes on it.
Boards C and D are untouched. Barrage and Volley strip preparations at
release; the fan flies plain and the token is already gone.

## The nine

| Skill                     | Take                           | Worn                                                                      | Land                                                               | End or other case                                                            |
| ------------------------- | ------------------------------ | ------------------------------------------------------------------------- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| Seeking Arrows            | the eye in the spark           | the eye at the slot; a stanced foe shows nothing, unblockable is no event | the renderer's gold star and float, nothing of ours                | the snap on `endedBySwing` or `spentBy`                                      |
| Read the Wind             | the wind in the spark          | the wind; the one token with anything behind it                           | the renderer's sprite, simply further along; the speed is cut      | Barrage strips it: the token is gone before the fan, no beat                 |
| Rapid Fire                | the pair in the spark          | two fletches, one arrow ever in the air                                   | the renderer's star and float; nothing claims faster               | the faster bow pose is the renderer's, the fletch rides through it           |
| Glass Arrows (elite)      | the glass, gold-rimmed spark   | the glass and the elite band                                              | a hit: the renderer's star, the +16 has no event                   | a block: guard beat and Block float, then the shatter on `applied` bleeding  |
| Marksman's Wager (elite)  | the wager's mote, 1 s          | the mote at the nock, still                                               | won: board D's return at the grip, `energyOnly`                    | lost: the return reversed, needs `casterLost` in `playsAtCaster` or is cut   |
| Expert Focus              | the bracket in the spark       | the bracket, an empty frame                                               | an attack skill's arrow: the focus closing beside board A's strike | a plain arrow: no rider, no message, the discount never shows                |
| Trapper's Focus (elite)   | the stake, no arrow            | the stake, the elite band                                                 | the renderer's star, nothing of ours                               | laying a trap: the renderer's cast glow and the stake; nothing claims a trap |
| Barbed Arrows             | the barb; the -40 armor is cut | the barb                                                                  | the hooks on `applied` bleeding beside the renderer's star         | under Determined Shot: board D's drive and the hooks, same tick              |
| Melandru's Arrows (elite) | the leaf, gold-rimmed spark    | the leaf and the elite band                                               | the hooks on `applied` bleeding                                    | enchanted foe: the leaf-fall on `damage >= 1`, never the 24                  |

### Seeking Arrows

The eye is a hollow ring where a head would be: it sees, it does not
cut. The take and the worn are the whole look while it lasts;
`attacksUnblockable` logs nothing, and a hit on a stanced foe is a plain
hit with the renderer's star. The one beat the status has of its own
is its end: `endsWhenBearerMisses` fires `bearerMissed`
(`weapon-attack.ts:1281`), a `status-expired` in the landing's message,
which the renderer surfaces as `OnBodyFrame.endedBySwing` for a plain
arrow and `spentBy` naming the attack skill. Both get the snap. A swap
logs no event for the replaced preparation at all, a Barrage strip is a
`status-removed`, and the renderer sets both fields from `status-expired`
only, so neither can fire the snap by mistake.

### Read the Wind

The wind is two steel lines trailing the shaft, a still that does not
stream. The speed is real, folded into `flightSeconds` at release
(`simulation.ts`), but the projectile does not say why, and reading
the shooter's statuses while it flies is forbidden by the epic. Cut,
by the architect's decision on this card. Nothing of ours moves faster
than the renderer's sprite.

### Rapid Fire

The pair is two of the same plain fletch. It is the one token that is
two things, and that is all it claims. `attackDurationMultiplier` is
the renderer's bow pose, drawing and releasing sooner; the fletch rides
at the slot through it.

### Glass Arrows

The glass is a pane, white at half alpha over a blue hairline: it
shows what is behind it. The +16 has no event, so a hit is a plain hit
with a heavier float. The rider exists only on a block:
`attackBlockedRiders` (`weapon-attack.ts:970`) lands its own message
under `ranger.glass-arrows` with `applied` bleeding on the blocker. The
shatter plays there, off the guard point the renderer's guard beat
already flared, and the drops are the renderer's bleeding cue.

### Marksman's Wager

The stake is Energy, so the token's mote is blue. `recordHit` and
`recordFailedHit` (`status.ts:3373-3396`) push an `energy-gain` or an
`energy-loss` on the Ranger under `ranger.marksmans-wager`, hitting
nobody. Won is board D's return at the grip, the blue star and two
motes drawn in on the shot's line, played by `energyOnly`. Lost is the
same return reversed, the motes leaving up off the bow hand. Both draw
at the Ranger and need `casterBounds` (#5403). The loss is the one ask
of this board (below).

### Expert Focus

The bracket is a sight: a frame with nothing in it, because it is the
Ranger's eye and not a payoff. The cost discount has no event and never
shows. `onAttackHit` here is attack skills only: a plain shot under
Expert Focus fires no rider and logs no message, and the renderer's
star is the whole land. An attack skill's hit lands the rider's own
message with one `damage`, and the focus closes on the entry beside
that skill's own board A to D strike.

### Trapper's Focus

The stake is the one token that is not an arrow, because this is the
one preparation that never touches one. It has no `onAttackHit`, no
`onAttackBlocked`, no trigger: every arrow under it is plain in every
message. Laying a trap gets the renderer's cast glow, and the stake
rides at the slot. Nothing of ours claims a trap or an interrupt that
did not happen. The architect kept it on this board.

### Barbed Arrows

The barb is the head that will leave the hooks. The -40 armor while
activating is a `skill-effect` status (`barbed-arrows-armor`) worn for
the take only, and is an amount: cut. The rider lands its own message
under `ranger.barbed-arrows` with `applied` bleeding on every hit, plain
arrow or attack skill: the hooks, beside the renderer's star or beside
board D's drive, and the drops are the renderer's.

### Melandru's Arrows

The leaf is the family's green at a size the vanes never are. On a foe
with no enchantment the land is Barbed Arrows' exactly: the hooks on
`applied` bleeding. On an enchanted foe the rider's message carries one
`damage` as well, and the leaf-fall plays: three leaves off the entry,
400 ms. `damage >= 1` is the key, never the 24; the float carries the
number.

## Reads apart

At 1 px/u, nine Rangers beside a bare one, the tokens differ in
silhouette, not detail: a ring, trailing lines, a pair, a pane, a mote,
a frame, a peg, barbs, leaves. Four wear the gold band. The slot is the
same on all, so the eye finds the token before it reads it. The bare
Ranger's bow is the same bow: a preparation never touches it, so "no
token" reads as "nothing prepared" rather than as a different weapon.

From boards A to D: nothing of this board is on the arrow or on the
land's strike. The hooks stand out of the entry; board A's barb (Pin
Down) ticks the shaft at the legs. The focus is a closing frame; board
D's glint is a flash along the shaft. The wager's return is board D's
return, deliberately: a payoff on the Ranger's bar has one shape in the
family, and the Wager only adds its reversal.

From the renderer: the fletch is beside the rings, not on one, and
smaller than the renderer's status icon triangle in the bar. The take's
spark sits in the hand over the cast glow and never at the feet.

## The stack

Preparation is an **exclusive category** (`EXCLUSIVE_CATEGORIES`,
`status.ts:97`): one is worn at a time, and casting another replaces
it. So the stack is never two tokens at one slot, and the Ether-sash
smear of #5386 cannot happen here. The swap panel shows it: wearing
Seeking Arrows and casting Read the Wind, the eye stays at the slot
through the take and goes as the wind arrives, with no snap, since the
end is the swap's and not an arrow's.

What does stack is the fletch with the renderer's own layers: a Ranger
in a stance, enchanted, with the preparation worn, has two rings at
the feet and the fletch at the back shoulder, and they never touch.
With a trap being laid, the cast glow and bar sit over the body and
the fletch stays behind the shoulder. At the land, the rider's hooks
or leaf-fall sit beside board D's drive or glint from the skill's own
message in the same tick: three messages, one tick, nothing repainting
anything.

## Floors

The kit (the fletch, the hooks, the leaf-fall, the shatter, the focus,
the wager) on the four shipped floors:

- **heavenly ground `#e8dfc8`**, the risk: the glass pane nearly
  matches the stone, so the shatter holds on its blue hairlines; the
  hooks and the focus lean on their iron. The leaf-fall and the wager's
  blue read at once. The fletch's iron shaft holds against the pale.
- **wet sand `#878472`**: the steel faces share the sand's value, so
  every mark holds on its iron outline, as board A's do. The glass
  gains, the white reading as glass should against a dull floor.
- **Training Ground grass `#353926`**: the leaf and the leaf-fall are
  green on green and hold on their dark midrib and fletch-dark edge,
  as the vanes always have. The hooks, the focus and the shatter are
  bright here.
- **the hall `#3a3834`**, the darkest floor, the family's best. The
  fletch at the slot reads from across the arena by its lit shaft and
  green vanes; the glass is brightest here, and the hooks' lit tips
  carry them over the iron.

## Reduced motion

One frame held 300 ms, no travel of ours. The fletch is a still
already. The snap's halves hang apart; the shatter and the leaf-fall
stand at full reach; the focus is closed; the wager's motes stand off
the hand instead of drawing in or leaving. The take's spark is held at
its last-third size with the head lit. No shakes, no camera.

## For the renderer

Checked against `origin/main` at `48ddcac`:
`packages/game-core/src/skills/catalog/ranger.ts`,
`statuses/ranger.ts`, `status.ts`, `weapon-attack.ts`,
`packages/game-core/src/match/simulation.ts`,
`apps/web/src/render/combat-feedback.ts`, `cast-beats.ts`,
`projectiles.ts`, `status-icons.ts`, `body-rings.ts` and
`skill-signatures.ts`, on 2026-12-20.

- **How the art sits on the renderer.** Each preparation is one
  `SkillSignature` with three hooks: a `cast` art drawing the spark at
  `CastFrame.hand` over the renderer's cast glow (`castGlow`,
  `cast-beats.ts:60`); an `onBody` art drawing the fletch at the quiver
  slot from `OnBodyFrame.at`, `radius` and `facing`, screen-fixed; and,
  for Glass, Wager, Expert Focus, Barbed and Melandru's, an `impact`
  art keyed by the preparation's id that `signatureStrikeOf`
  (`combat-feedback.ts:219`) reaches from the rider's own message. No
  `ProjectileArt` for any of the nine. Nothing repaints the sprite,
  the gold star, the guard flare, the cast glow, the rings, the
  bleeding drops or a float.
- **No preparation ring.** `body-rings.ts` draws rings for stance and
  enchantment categories and none for `preparation`. The fletch is the
  only world tell and asks for no ring. The bar's triangle icon
  (`status-icons.ts:8`) is untouched.
- **The prepared arrow in flight is cut**, by the architect's decision
  on this card. `WireProjectile` carries `attackSkillId` and nothing
  about the shooter's preparations; the status can end mid-flight, and
  `removePreparations` (`weapon-attack.ts:1340-1356`) strips every
  preparation at a Barrage or Volley release with a `status-removed`
  per status. No `WireProjectile` field is asked for. If a later slice
  wants it, that is its own server-derived field card.
- **Read the Wind's speed is cut.** `projectileSpeedMultiplier` is
  folded into `flightSeconds` at release. Comparing an arrow's flight
  time with the bow's would be a client heuristic. Nothing draws it.
- **Seeking Arrows' end.** `bearerMissed` logs `status-expired` on the
  Ranger in the failing arrow's landing message, for a miss, block,
  dodge or obstruction. The `onBody` art reads `endedBySwing` (a plain
  arrow failed) or `spentBy` (an attack skill's arrow failed) and plays
  the snap. Nothing else can fire it: a swap logs no event for the
  replaced preparation (`StatusSet.apply` removes it silently,
  `status.ts:3815`, and `landStatus` reports only `endsWhenBearerGains`
  ends), a Barrage strip is a `status-removed`, and `SpentEnds`
  (`guard-beats.ts:162`) reads `status-expired` only. Running out is
  `null` and `false`. No filter is needed.
- **The riders' messages.** `applyRiders` (`weapon-attack.ts:1003`)
  lands Barbed, Melandru's and Expert Focus as their own
  `cause: "skill"` message under the preparation's id onto `fired`, in
  the same tick as the arrow's own message, as Disrupting Accuracy does
  (#5488, `combat-feedback.test.ts:2175`). `attackBlockedRiders`
  (`:970`) does the same for Glass Arrows on a block. Each rider's look
  lands at the foe from its own `ImpactFrame`: hooks on
  `applied` containing bleeding, the focus on `damage >= 1`, the
  shatter on `applied` bleeding with the blocker as the hit. A plain
  arrow under them stays the renderer's plain shot; an attack skill's
  arrow keeps its board A to D strike, and the rider lands beside it.
- **Melandru's bonus** is `damage >= 1` in the rider's own message, and
  only then the leaf-fall. The bleed alone is `applied`. Never the 24.
- **Glass Arrows' +16** has no event. No hit look. The shatter needs
  the block's rider message only.
- **Marksman's Wager, the one ask.** Won is `energy-gain` on the
  Ranger, nobody hit: `playsAtCaster` (`combat-feedback.ts:170`) plays
  it with `energyOnly` today. Lost is `energy-loss` on the Ranger,
  nobody hit: the strike has `casterLost` (`skill-signatures.ts:380`)
  but `playsAtCaster` has no `casterLost` clause, so an `impact` art
  with no hits and only a loss is never played. **Ask: a
  `casterLostOnly` art flag, or `casterLost` folded into the existing
  clause**, one line in `playsAtCaster`. If declined, the loss is cut
  and the float carries it. Both wager beats draw at the Ranger and
  declare `casterBounds` (#5403) so a view that holds the Ranger but
  not the foe still plays them.
- **Barbed Arrows' -40 armor** is `barbed-arrows-armor`, a
  `skill-effect` status worn during the take. An amount, no event
  beyond its apply and expire: cut. The take draws the barb only.
- **Rapid Fire, Expert Focus's discount, Trapper's Focus**: no event
  beyond the take and the worn status. The worn mark is the pair, the
  bracket, the stake. Nothing claims faster, cheaper or a trap.
- **The take** draws in the cast hook's `hand`, and the spark grows
  with the cast's progress from `CastFrame`. The elite sigil is at
  `feet`; the two never meet. Trap casts under Trapper's Focus are the
  renderer's cast glow alone.
- **The stack**: `preparation` is in `EXCLUSIVE_CATEGORIES`, one worn
  at a time. The `onBody` art never has to draw two tokens at one slot.
- **A missed, dodged or obstructed arrow**: no rider message, nothing
  of ours, except Seeking's snap (`endedBySwing`, `spentBy`) and the
  Wager's loss (above).
- **Caster-drawn art in an `impact`**: the Wager's two beats. Both
  declare `casterBounds`.

## Out of scope

Boards A to D (#5464, #5472, #5474, #5488, #5491, #5499, #5500, #5506)
and Disrupting Accuracy (board B). Apply Poison, Kindle Arrows, Ignite
Arrows and Choking Gas (board H). The Expertise stances (board F),
Favorable Winds (board J), traps, Beast Mastery, pets. The renderer's
bow pose, projectile sprite, category rings, cast glow, gold star,
guard beats, bleeding cue and floats. Sound, mechanics and game code.
