# Marksmanship, the interrupting shots: signature study (Ranger slice, board B)

Part of #5273. Board B of the Ranger's Marksmanship line: the eight
interrupting shots, Broad Head Arrow, Punishing Shot, Savage Shot,
Concussion Shot, Disrupting Shot, Disrupting Accuracy, Distracting Shot
and Magebane Shot. Distracting Shot is Expertise in the catalog and
Magebane Shot has no attribute. They are here because the interrupt is
one look, as the board A study argued. The board is
[`5273-steel-interrupts-study.png`](5273-steel-interrupts-study.png),
drawn by `scripts/assets/5273-steel-interrupts-study.mjs` from
`scripts/assets/steel-interrupt-vocab.mjs`. That vocabulary stacks on
board A's `steel-arrow-vocab.mjs`, which stacks on the Warrior's
`steel-study-vocab.mjs`. The doc is the reasoning and the renderer notes.

The board takes board A's family whole: the point on the draw, the smear
in flight, the strike and the shaft standing on the land, the push for a
bonus and the handovers to the renderer's cues
([`5273-steel-arrows-study.md`](5273-steel-arrows-study.md)). It also
takes #5472's `WireProjectile.attackSkillId` as given: an interrupting
arrow is a skill arrow in flight because the wire says so, and this
board asks for nothing more on the projectile. It adds **one beat across
all eight, the interrupt**, which board A cut. The family's job is that
the interrupt shows **only when the arrow really cut a cast or a swing
short**. An arrow that hits a foe who was not casting is board A's plain
strike and nothing more.

## Family language

Steel interrupts at the hand. The Warrior's parry
([`5273-steel-blows-study.md`](5273-steel-blows-study.md)) is two blades
crossing at the foe's hand, with a six-point spark at the cross. The
arrow's interrupt is **the parry at a distance**:

- **The pin** (`interrupted`). Board A's strike moved off the chest to
  the foe's near hand, a quarter turn round the rim, the hand that casts
  or swings. The shaft stands through the hand, vanes on, for board A's
  half second. The parry's six-point spark `#fff6d6` is at the entry
  with an edge four-point star at its heart. Two steel ticks behind the
  hand along the flight show where the hand was thrown back. The
  renderer's gold attack star stays at the chest, where every
  attack-skill hit has it, so the pin never sits on it.

Three payoffs sit on top of the pin, each in a place of its own:

- **The daze** (dazed in `applied`). Board A's handover rule. Three
  stars in the renderer's Dazed colour `#fff3b0` are thrown from the
  pinned hand up to the head over 400 ms. After that the renderer's two
  orbiting Dazed sparks (`body-conditions.ts`) are the whole read. On a
  hit with no interrupt the stars leave from the chest.
- **The second bite** (`damage` counts two). Disrupting Shot's bonus
  packet. A steel four-point star with an iron rim sits out the far side
  of the body, the piercing damage gone through, with two sparks thrown
  on along the flight. It has no shaft, because it is not a second
  arrow, and no gold of its own.
- **The readied spark**. Disrupting Accuracy's cast, the board's one
  self look. A six-point steel spark sits at the empty bow hand, green
  at its heart, and grows from 3 to 7 u over the 2 s cast.

Colours are board A's. Steel `#c4ccd6` is on the ticks and the second
bite, iron `#4a4e58` outlines everything, and the Ranger's fletch
`#8fd36b` is on the vanes and the readied heart. The spark is the
Warrior's parry spark. The Dazed yellow is borrowed from the cue it hands
to. Elites keep board A's rim on the point and the smear, and nothing
else changes: the pin is the same pin on Broad Head, Punishing and
Magebane as on the plain shots.

Board A's two rules still hold. **The pin is the same size on every
shot**: a bigger pin for a bigger interrupt would be a number. **Nothing
of ours loops**: the pin is half a second and the daze 400 ms. A worn
Disrupting Accuracy is its status icon alone for its 36 s.

### Beside Arcane's snap

The Mesmer's snap (`arcane-interrupts.ts`, `arcane-vocab.ts`, #5373)
sits at the hand too, not at the head as board A's reads-apart panel
drew it. The renderer draws it about 0.55 of the body's height up, 10 px
toward the caster. The two are told apart by shape and colour, never by
place. The snap is a lilac glass dot `#a99ab8` crossed by two pink
hairlines `#ff8fd4` over plum, reached by a glass thread from the
Mesmer's hand, and it turns plum and fades. The pin is a steel shaft
standing in the hand with a warm white spark, reached by an arrow. It
borrows none of the snap's glass, thread or pink, and the snap has no
shaft.

## The eight

Row numbers are the board's. The draw and the flight are board A's on
every row, so the land and the other case carry the board.

1. **Broad Head Arrow** (elite, 10e, 0 s, 10 s): Dazed 17 s on every
   hit. It has no interrupt effect of its own. Applying Dazed cuts a
   spell (#546), which logs `interrupted` in the same shot entry. On a
   spellcaster: the pin and the daze from the hand. On a foe not
   casting a spell: board A's strike and the daze from the chest. No
   push, because it has no bonus.
2. **Punishing Shot** (elite, 10e, 1/2 s, 5 s): +18, interrupts. The
   pin and board A's push at 1, since the bonus is always on. Not
   casting: the strike and the push, a Power Shot that came early. That
   is the other case for every interrupting row.
3. **Savage Shot** (10e, 1/2 s, 5 s): interrupts; +25 if the foe was
   casting a spell. The plain pin, and the board's baseline. The bonus
   is a conditional fold into the arrow's one damage event, so nothing
   says it fired: no push. A cut spell and a cut swing look alike,
   honestly.
4. **Concussion Shot** (25e, 1/2 s, 5 s): 13, no weapon damage;
   interrupts a spell, and if it did, Dazed 17 s. On a spell: the pin
   and the daze from the hand, Broad Head's land on a caster.
   `interrupted` and dazed in `applied` come together. On a foe already
   Dazed the arrow's own hit cuts the spell first (#817). Its interrupt
   then finds nothing but logs no miss, the daze is refreshed, and the
   land is the same. On a swing, or with nothing to cut: no interrupt, no
   daze, and a smaller strike at 0.85, as board A's Needling Shot,
   because the arrow had no weapon roll.
5. **Disrupting Shot** (10e, 1/2 s, 15 s): interrupts; if it did, 34
   piercing damage. The pin and the second bite. The bonus is its own
   `damage` effect, so the hit's `damage` counts two (a count, never the
   34). It comes only after a cut, of a cast or of a swing. Not casting:
   `damage` counts one and board A's strike stands alone.
6. **Disrupting Accuracy** (5e, 2 s, 12 s): a preparation that puts its
   status on the Ranger for 36 s; a bow critical interrupts. The cast is
   the readied spark. The status is a self cast with no attack, so the
   renderer's halo plays and our cast art draws beside it. The trigger
   rides a plain bow shot with no skill on it: no point, no smear, no
   vanes. A critical on a caster: the pin, without the gold star, from
   the rider's own entry (see _For the renderer_). A critical on a foe
   not casting: nothing of ours. A critical Savage, Distracting or
   Disrupting Shot under it: the skill cuts first, so the pin is the
   skill's, and the rider's entry is a miss.
7. **Distracting Shot** (5e, 1/2 s, 10 s, Expertise): 13, no weapon
   damage; interrupts, and the cut skill is disabled 20 s. The pin. The
   disable is the lock layer's pane (#5373) and the board draws nothing
   new for it. In the air and on the land it is Savage Shot's twin, and
   the pane and the bar say which.
8. **Magebane Shot** (elite, 10e, 1/2 s, 5 s, no attribute):
   unblockable; interrupts, and a cut spell is disabled 10 s. The pin
   plays through a stance's ring with no tell of ours, board A's rule
   for the unblockable shots. A spell cut gets the lock pane, a swing
   cut does not. That is the one difference the frame shows, and it is
   the renderer's.

### Splitting the board

Eight skills fit one card under the epic's twelve. The card should stay
one slice: every row is the pin plus at most one payoff the vocabulary
already has. Board C (the volleys and the preparations) keeps its own
cut. Disrupting Accuracy is a preparation but stays here: its only look
in play is the pin.

## Reads apart

From board A: the pin is at the hand, a quarter turn round the rim; board
A's strike is at the chest on the line of flight. On a foe the arrow did
not cut, every row is board A's strike. The pin never draws as a
promise.

Within the board, the eight split by payoff, not by the pin. The daze
(Broad Head, Concussion) rises to the head. The push (Punishing) is on
the floor. The second bite (Disrupting Shot) is out the far side. The
lock pane (Distracting, Magebane on a spell) is the renderer's, on the
left. Savage Shot is the pin alone. Concussion Shot's land on a foe it
did not cut is the one smaller strike. Disrupting Accuracy's trigger
arrow is the one plain arrow. Elites keep board A's gold rim on the
point and the smear. Savage and Distracting Shot are twins in the world,
as Penetrating and Sundering Attack are on board A, and the bar and the
pane say which.

Across the families, at 1 px/unit (the reads-apart row): the Warrior's
parry is two blades crossing at the hand with the same spark. The pin is
the spark with a shaft standing in the hand. Arcane's snap is lilac
glass with a pink cross at the hand. The pin and the parry share their
spark because they are the same family's interrupt.

## The stack

A foe pinned while in a stance (the renderer's pale ring at r+5),
enchanted (brass at r+3.25), hexed (the violet halo), Dazed (the
renderer's sparks at the head), with its cut skill locked (the pane at
the hand slot on its left). The pin sits on the near hand on the rim,
inside the stance ring and over the brass one for its half second. The
daze stars rise into the Dazed cue's own place and hand over to it.
With the caster on the foe's left, the pin and the lock pane meet: the
pin is gone in half a second and the pane stays its 10 or 20 s, so the
pane wins. Nothing reaches r+8: the health bar, the cast bar and the hex
halo stay clear.

## Floors

The kit (a pin, a pin with the daze, the second bite, a shot in flight)
on the palest and darkest shipped floors.

- **Heavenly ground** `#e8dfc8`: the risk, as for every steel mark.
  The spark is the palest thing on the board and leans on the iron dot
  at its heart and on the shaft's iron outline. The daze stars carry an
  iron rim and lean on the renderer's cue after 400 ms.
- **Wet sand** `#878472`: the spark and the ticks hold on their iron.
  The second bite's iron rim keeps it off the sand, whose value its
  steel face shares.
- **Training Ground grass** `#353926`: the spark is at its brightest.
  The vanes standing in the hand keep their dark fletch outline, as on
  board A.
- **The hall** `#3a3834`: the family's best floor. The spark reads as a
  flash at the hand from across the arena.

## Reduced motion

One frame held 300 ms, no travel of ours, as board A. The pin and the
second bite are stills already. The daze stars stand where they are
drawn and do not rise. The readied spark sits at its full size for the
cast rather than growing. The renderer's Dazed sparks are its own.
Nothing on this board shakes the camera or the body.

## For the renderer

Checked against `origin/main` at `6588605`:
`packages/game-core/src/skills/catalog/ranger.ts`,
`packages/game-core/src/skills/effects.ts`,
`packages/game-core/src/skills/weapon-attack.ts`,
`packages/game-core/src/match/simulation.ts`,
`packages/game-session/src/match-host.ts`, `wire.ts`,
`packages/game-protocol/src/p2p.ts`,
`apps/web/src/render/combat-feedback.ts`, `skill-signatures.ts`,
`skill-locks.ts`, `arcane-locks.ts` and `arcane-interrupts.ts`, on
2026-12-19.

- **The pin keys on `interrupted` and nothing else.** `combat-feedback.ts`
  sets the hit's `interrupted` from an `interrupted` or
  `attack-interrupted` event on the target. An interrupt that finds no
  cast logs `interrupt-missed` (`effects.ts`), which is no hit of its
  own, so `interrupted` stays false and the land is board A's strike. A
  blocked, missed, dodged or obstructed arrow logs `attack-blocked`,
  `attack-missed` or `attack-dodged`, or never lands. The skill's effects
  do not run, so there is no hit, no interrupt and nothing of ours.
  Magebane is `unblockable` in the catalog. The block never happens,
  and the pin plays through the ring from real events.
- **The cut skill's id is not on the frame.** The `interrupted` event
  carries the cut skill's `skillId`, and `attack-interrupted` carries
  none, but both fold into one boolean on `ImpactHit`. Spell or swing is
  therefore not on the frame. No look needs it. Savage Shot's spell bonus
  is cut (next point), and Magebane's spell-only disable is drawn by the
  lock layer from its own `skill-disabled`. **Cut**, and no render-only
  field is asked for.
- **Savage Shot's bonus is invisible.** `settleBlow` folds the
  conditional +25 into the arrow's one damage packet
  (`weapon-attack.ts`), so `damage` counts one either way. **Cut**: the
  row reads only as `interrupted`, and the float carries the number.
- **Disrupting Shot's `damage` counts two.** Its bonus is a separate
  `damage` effect after the interrupt, so the hit takes two damage
  events. `ImpactHit.damage` is documented as a count ("two for a bonus
  strike"), so it is a real field to key on. The second bite keys on
  `damage >= 2` together with `interrupted`, never on the 34.
- **Concussion Shot dazes only on a cut spell.** `interrupted` and
  dazed in `applied` arrive in the same entry. On a foe already Dazed
  (#817) the arrow's own hit cuts the spell before the effect runs. The
  effect then finds nothing but is not logged as a miss, so the frame
  still carries `interrupted` and the refreshed Dazed. A chant is not a
  spell and is not cut.
- **Broad Head Arrow interrupts through Dazed.** Dazed is applied on
  every hit. Applying it calls `interruptIfCastingSpell` (`effects.ts`),
  which logs `interrupted` in the same shot entry, for spells only. The
  daze keys on dazed in `applied` on every hit, the pin on `interrupted`.
- **Distracting and Magebane Shot's disables are the lock layer's.**
  Both send `skill-disabled` on the target with the cut skill's id, and
  only after an `interrupted`. Magebane's sits inside "if a spell was
  interrupted". The lock layer draws it for every viewer as a grey pane
  at the hand slot on the body's left (`skill-locks.ts`). The board draws
  nothing new. **One ask, render-only and the renderer's call:**
  `arcane-locks.ts` freezes Arcane's pink snap inside the pane when the
  same message interrupted the body. On a Ranger's disable that is a
  Mesmer look. The board would draw the pane plain for a Steel message,
  and the pin has already said "interrupted".
- **Disrupting Accuracy's trigger is its own entry.** `criticalHitRiders`
  (`weapon-attack.ts`) runs for a bow critical and logs through
  `#logFired` an entry under `ranger.disrupting-accuracy`, with the
  archer as caster and the victim as target. Its events are
  `interrupted`, `attack-interrupted` or `interrupt-missed`. It has no
  projectile, no `skill-used` and no damage: the damage is in the
  arrow's own entry. The pin is `impact` art under the preparation's id
  and draws without the gold star. The caster point is the archer's hand
  (`arena-scene.ts`). The critical itself is `critical` on the arrow's
  damage event only. No hit field carries it and nothing of ours needs
  it: the rider entry exists only because a critical fired. The arrow
  that carried it is a plain bow shot with no `attackSkillId`, so it has
  no smear. The cast is a self cast with no attack: `castGlow` plays and
  the readied spark is `cast` art. Worn, the status has no `onBody` of
  ours.
- **A critical interrupting shot under Disrupting Accuracy** (#5480).
  `criticalHitRiders` runs after the skill's own effects and
  `onCritical`. On a critical Savage, Distracting or Disrupting Shot,
  the skill's own entry carries `interrupted`, so the pin, Disrupting's
  second bite and Distracting's disable all come from the skill. The
  rider's entry then carries only `interrupt-missed`: no pin from
  Disrupting Accuracy.
- **Caster-drawn art needs `casterBounds` (#5403).** Only the readied
  spark is at the Ranger, and it is `cast` art drawn during the cast,
  not impact art drawn there after the land. No `impact` on this board
  paints at the caster's hand: the pin, the daze and the second bite are
  all on the foe, so none of them needs `casterBounds`.
- **Punishing Shot's push** keys on `damage` on the hit, as board A's
  pushes do. Its bonus is always on, interrupt or not.
- Nothing here reaches r+8. Reduced motion holds each beat at one frame
  for 300 ms.

## Out of scope

Board A (#5464, #5472, the twelve arrows). Board C, the volleys, the
preparations and the rest: Barrage, Volley, Splinter Shot, Arcing Shot,
Crossfire, Dual Shot, Forked Arrow, Seeking Arrows, Read the Wind,
Favorable Winds, Prepared Shot, Rapid Fire, Determined Shot, Keen Arrow,
Precision Shot, Marauder's Shot, Sloth Hunter's Shot, Body Shot, Called
Shot, and the rest. Also out: Expertise, Beast Mastery and Wilderness
Survival beyond Distracting Shot; the other no-attribute shots; pets;
"intent", aiming at a foe who is casting before the arrow lands; the
renderer's bow pose, projectile sprite, gold star, condition cues, floats
and lock layer themselves; sound, mechanics and game code.
