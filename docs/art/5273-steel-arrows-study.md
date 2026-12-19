# Marksmanship, the arrows: signature study (Ranger slice, board A)

Part of #5273. Board A of the Ranger's Marksmanship line: the twelve
arrows, Power Shot, Pin Down, Crippling Shot, Hunter's Shot, Screaming
Shot, Melandru's Shot, Burning Arrow, Debilitating Shot, Penetrating
Attack, Sundering Attack, Focused Shot and Needling Shot. It is the first
Ranger board, so it sets the family language the later Marksmanship,
Expertise, Beast Mastery and Wilderness Survival boards extend. The
board is [`5273-steel-arrows-study.png`](5273-steel-arrows-study.png),
drawn by `scripts/assets/5273-steel-arrows-study.mjs` from
`scripts/assets/steel-arrow-vocab.mjs`, which stacks on the Warrior's
`steel-study-vocab.mjs`; the doc is the reasoning and the renderer
notes.

The family's job: a skill shot must read as more than a plain bow shot
from the moment it is nocked to the moment it lands, and the condition
shots must hand their payoff to the cue the body already wears. Every
look here sits on top of what the renderer already draws for a bow
attack: the bow bent and the arrow nocked through the wind-up
(`weapon-pose.ts`), the arrow sprite in flight (`arena-scene.ts`, the
wire's projectile), the gold star on an attack-skill hit
(`body-impacts.ts`) and the condition cues on the body
(`body-conditions.ts`, the ported clot of #5378). None of those is
repainted. A skill arrow **rides** the plain projectile: the renderer's
sprite still flies, and the signature draws around it.

## Family language

Steel is the weapon meeting the body, and the arrow is **the edge
stretched over the distance**. The Warrior's blow is one frame on the
line of the swing; the Ranger's shot is the same edge with time in it,
so the family has four beats where the Warrior had one:

- **The draw.** The renderer's bow at full draw for the wind-up (half
  the activation, or half a bow swing). Ours is **the point**: the
  arrowhead lit, a steel star growing at it through the draw, and green
  vanes at the nock. The point sits on the nocked arrow, ahead of the
  body, and never on the body.
- **The flight.** The renderer's sprite is wood with a steel head and no
  vanes. A skill arrow has the vanes and **the smear**: a steel streak
  trailing the head, lit along its spine, iron at its edge. It is as
  long as the arrow is fast, 38 u times the shot's speed over the
  longbow's, so the three speeds on this board are three lengths.
- **The land.** The renderer's gold star where the arrow meets the body.
  Ours is **the strike**: four steel sparks thrown back along the line
  of flight and the shaft standing in the body at its angle for half a
  second, 18 u of it showing. The standing shaft is the one thing a
  blow never has and the family's clearest tell.
- **The payoff.** **The push** is the Warrior's stamp at 0.8 behind a
  foe a damage shot drove back, 1 for a heavy shot. The condition shots
  pay with **a handover**, 400 ms of a mark in the cue's own colour, then
  the renderer's cue alone: **the barb** (iron barbs on the shaft, the
  strike low on the legs, three dust puffs behind the feet) for
  Crippled; **the cut** (three drops off the entry) for Bleeding; **the
  brand** (the shaft's end hot and three tongues at the entry) for
  Burning. **The drain** is a blue four-point star at the entry and two
  blue motes off the head for an Energy loss. **The pierce** is the
  arrowhead drawn out the far side of the body.

Colours are the Warrior's steel: `#dfe6ec` edge for the spine and the
sparks, `#aab4be` steel for the smear and the head, `#4a4f55` iron for
the outlines, and the renderer's gold for the star. The Ranger's own
accent is the fletch, `#8fd36b`, the one green on the board, on the
vanes and nowhere else. The handovers borrow the cue colours they hand
to, `#c9b48a` dust, `#ff7b72` drop, `#ffa657` flame, so the mark is
already the cue's colour when the cue takes over. The drain is the
family's `#7cc4ff` energy blue, Arcane's loss in Steel's hands. Elites
take the `#e8c26a` rim on the point, as the Warrior's elites take it on
the edge.

Two rules keep the family honest. **The point is the same size on every
shot**: a bigger point for a bigger shot would be a number, and the
client is given none. **Nothing of ours loops**: the handover is 400 ms
and the standing shaft half a second; a condition a shot put on looks,
after that, like one a sword put on.

## The twelve

Row numbers are the board's.

1. **Power Shot** (10e, 0 s, 3 s): +45. The baseline. The point, the
   plain smear, the strike at the chest and the push at 1 for the heavy
   bonus. Everything on this row is the family with nothing added; the
   other eleven are read against it.
2. **Pin Down** (15e, 0 s, 8 s): Crippled 12.6 s. The barb. The strike
   lands low, on the legs, iron barbs on the shaft, three dust puffs
   behind the feet; `applied` holds crippled. No push: a condition shot
   leaves its weight in the condition. At 400 ms the puffs are gone and
   the renderer's Crippled dust trails the feet.
3. **Crippling Shot** (elite, 10e, 0 s, 2 s): Crippled 12 s,
   unblockable. The elite barb, the point rimmed gold. The other case on
   the row is a foe in a stance: the arrow cannot be blocked, so the
   strike plays through the renderer's stance ring as if it were not
   there. There is no "unblockable" tell; the block simply never
   happens.
4. **Hunter's Shot** (5e, 1 s, 10 s): Bleeding 20.6 s. The cut, three
   drops falling off the entry in the drop colour. It applies on
   every hit, standing foe or not: neither the catalog nor the wiki asks
   for a mover.
5. **Screaming Shot** (10e, 0 s, 8 s): +22, Bleeding 17 s on a foe
   within earshot when it lands. The shriek: two pairs of thin speed
   lines beside the smear, the one flight that differs at the same
   speed. It screams per skill, not per data, whether or not the foe is
   near. The land within earshot is the strike, the push for the bonus
   and the cut; beyond earshot the strike and the push, no drops.
   Nothing says why: the server checks the 350 u at the landing and the
   client sees only what was applied.
6. **Melandru's Shot** (elite, 5e, 1 s, 12 s): Bleeding 21 s; +22 and
   Crippled 13 s on a moving or knocked-down foe. The elite point and
   smear. On a runner the land pays three places with no overlap: the
   cut at the chest, the barb's barbs and dust at the feet, the push on
   the floor. On a stander the strike and the cut only. The client has
   no "was moving" on a hit, and the +22 is folded into the one damage
   packet, so it cannot see the bonus either. Crippled in `applied` is
   the proxy for both the barb and the push: it is true exactly when the
   foe was moving or down, and it fails only if the bonus hit but
   crippled was not applied.
7. **Burning Arrow** (elite, 10e, 0 s, 5 s): +26, Burning 6.8 s. The
   brand: the shaft's end hot in the flame colour and three tongues at
   the entry, with the push for the bonus. The only warm mark of ours on
   the board, and it is borrowed from the cue it hands to.
8. **Debilitating Shot** (10e, 0 s, 10 s): the foe loses 8 Energy. The
   drain: the blue star at the entry and two blue motes rising off the
   foe's head. `energyLost` on the hit is the read; the blue 8 is the
   renderer's float. No push.
9. **Penetrating Attack** (10e, 1 s, 4 s): +13, 10% armor penetration.
   The pierce: the strike with the arrowhead out the far side of the
   body, drawn 7 u past the far rim so it clears the outline on every
   floor, and the push for the bonus. Armor penetration is not on any
   frame and has no event; it is the skill's constant, so the pierce is
   fixed per skill, not read from data.
10. **Sundering Attack** (10e, 1 s, 4 s): Penetrating's twin to the
    digit. The catalog gives the two the same cost, activation,
    recharge, bonus and penetration, and the family does not invent a
    difference the game does not have. Two skills, one look, on purpose,
    as Griffon's and Leviathan's Sweep: the bar says which. Should a
    balance pass ever split them, Sundering takes a second head behind
    the first.
11. **Focused Shot** (5e, 0 s, 8 s): +34, unblockable, the arrow three
    times as fast, your attack skills disabled 4.8 s. The long smear:
    the speed is real (`flightSeconds` is a third), so the smear is
    three times Power Shot's and the one flight that reads apart at a
    glance. The land is the strike and the push at 1 through a stance's
    ring. The price is `skill-disabled` per skill and the lock layer on
    your own bar (#5373); nothing in the world and nothing on the Ranger.
12. **Needling Shot** (5e, 3/4 s, 4 s): 26 damage and no weapon damage,
    the arrow 1.5 times as fast, recharges at once on a foe below half
    health, attacks disabled 2 s. The needle: a thin shaft and a small
    head under a smear at 1.5, the vanes still green, between Pin Down's
    smear and Focused Shot's. The land is a smaller strike at 0.85 with
    the needle standing in the body and the push at 0.8. The recharge is
    `recharge-reset` on the server with no event; the bar reads its own
    recharge from the snapshot and shows the slot ready.

## Reads apart

From the plain shot: a plain arrow is three pixels of wood at game zoom;
a skill arrow is a streak with a green tail, and it lands with a shaft
standing in the body. The point on the draw is a glint at 1 px/unit; the
bar does the rest, and the smear is what a player sees across the arena.

Within the family, the twelve split by beat. In the flight: three
lengths of smear (plain, 1.5, 3), the shriek's lines and the needle's
thin shaft. In the land: the strike's height (chest, or the legs for a
barb), the pierce's far head, the drain's blue. In the payoff: the push
on the floor, the barb at the feet, the cut and the brand at the chest,
the drain at the head. No two payoffs share a place, so Melandru's three
and Screaming Shot's two stack without overlap, and a Burning Arrow's
push never touches its brand.

Across the set, at 1 px/unit (the reads-apart row): the Warrior's blow
is edge, bite and stamp on the line of the swing; the arrow's strike
shares the blow's gold star and floor and adds the shaft at an angle.
Arcane snaps at the head in pink, Holy comes down onto the feet, Fire
pools on the ground. Steel's pale steel is the only cool grey in the
set, and the Ranger's green is the only green.

## The stack

A Ranger in a stance (the renderer's pale steel ring at r+5), enchanted
(brass at r+3.25), hexed (the violet halo), drawing an elite shot: the
point sits on the nocked arrow ahead of the body and never meets a
ring. Nothing of ours is on the Ranger's body at any beat; the skill
disables of Focused and Needling Shot live on the bar. On the foe, the
strike and the handovers are stills under half a second and stack with
nothing. Nothing reaches r+8: the health bar, the cast bar and the hex
halo stay clear.

## Floors

The kit (a strike and its push, a barb, a brand, a shot in flight) on
the palest and darkest shipped floors.

- **Heavenly ground** `#e8dfc8`: pale steel on pale stone is the
  family's risk, as for the blows. The iron outline carries the shaft
  and the smear, and the green vanes carry the arrow; the lit spine all
  but vanishes and is not missed. The dust puffs are the nearest to the
  floor and lean on their outline.
- **Wet sand** `#878472`: the smear's iron edge separates it from the
  sand; the push's band is the mark, its rim a hint.
- **Training Ground grass** `#353926`: the band sinks and the pale rim
  carries the push, the dark-decals rule from the #5273 QA. The smear's
  lit spine is at its best here.
- **The hall** `#3a3834`: the family's best floor. The sparks are the
  brightest marks on screen for their frame, the standing shaft reads
  whole, and the brand's tongues are the one warm note on a cool floor.

## Reduced motion

One frame held 300 ms, no travel of ours. The arrow itself still flies:
it is the renderer's sprite, and the smear is a still drawn at the
arrow's position each frame, so it moves with the sprite without
animating on its own. The strike, the barb, the pierce and the drain are
stills already; the dust, the drops and the tongues do not animate, and
the point does not grow through the draw but sits at its full size.
Nothing on this board shakes the camera or the body.

## For the renderer

Checked against `origin/main` at `45f7b84`:
`packages/game-core/src/match/simulation.ts`,
`packages/game-core/src/skills/effects.ts`,
`packages/game-session/src/match-host.ts`, `wire.ts`,
`apps/web/src/render/combat-feedback.ts`, `skill-signatures.ts`,
`cast-beats.ts` and `arena-scene.ts` on 2026-12-19.

- **A skill shot is a weapon shot, not a skill message.** The attack
  skill resolves into the bow's own shot: `simulation.ts` builds a
  `SkillHit` of kind `attack` carrying the skill, and the shot flies at
  the weapon's speed, `range / flightSecondsAtMaxRange` (`weapons.ts`;
  the longbow 0.59 s over 520 u), with the skill's `flightSpeed` on
  top. The landing is `#logShot`, which logs the cause skill under the
  skill id with `damage`, `status-applied` and `energy-loss`, so the
  landing entry's impact has `applied` and `energyLost` as any strike
  does. `skill-used` is logged at the release in its own entry. Bow
  skills therefore carry the bow's timing, and Focused Shot's and
  Needling Shot's speeds are real.
- **The smear needs one render-only field.** `match-host.ts` sends a
  projectile's `skillId` only when the hit is a `spell`; an attack's
  shot goes out with `null`, and `arena-scene.ts` paints a signature's
  `projectile` art only for a shot that has one. The server knows the
  skill (the `SkillHit` carries it), so this is one line on the wire:
  send the attack skill's id on its shot as well. Nothing on the client
  changes shape; the plain sprite still flies and `paintAir` draws the
  smear around it. Without the field there is no smear, and the family
  loses its flight beat.
- **The point needs a draw beat.** The wind-up of an attack skill is a
  cast with the skill's id (`attackHitSeconds`, `simulation.ts`), so
  `castingSkillId` is set on the frame, but `castGlow` in
  `cast-beats.ts` returns nothing when the skill has an `attack`, and
  the scene stops before the signature cast. Letting an attack skill's
  `cast` art paint while `castGlow` stays silent is a render-only
  change; whether to make it is the renderer's call. Cut until then: the
  draw is the renderer's bow pose and the vanes first appear in flight.
- **No hit on a blocked, missed, dodged or obstructed arrow**, and
  nothing of ours. Blocked and missed reach the client as
  `attack-blocked` and `attack-missed`, which float the word and play
  the sound; the sprite stops at the foe and fades in 0.12 s. A dodged
  arrow flies to its aim point; an obstructed one stops 1 u short of the
  wall or never launches. The smear goes with the sprite in every case.
  The two unblockable shots have no tell of their own: the block never
  happens, so the strike plays through the stance ring from real events.
- **The foe's state is not on the frame.** There is no "was moving" or
  "was within earshot" on a hit. Melandru's barb and Screaming Shot's
  cut key on `applied`, which is true exactly when the condition held.
  The push keys on `damage` on the hit, except Melandru's: its bonus is
  a conditional fold into the one damage packet, so its push keys on
  crippled in `applied`, the same condition. That is a proxy, and it
  fails if the bonus hit but crippled was not applied. Nothing keys on an amount: the
  push is 1 or 0.8 by skill, not by number.
- **Armor penetration and adrenaline are not on the frame.** Neither
  has an event. The pierce is fixed per skill (Penetrating and
  Sundering), as the catalog's constant; no Marksmanship arrow here
  costs adrenaline.
- **Energy loss is on the hit.** Debilitating Shot's `energy-loss` gives
  the hit `energyLost`, and the drain keys on it, never on the 8. The
  renderer floats the number.
- **The disables are the bar's.** Focused and Needling Shot send
  `skill-disabled` per lengthened skill, and the lock layer (#5373)
  shows them on the Ranger's own bar. No impact or cast art draws for
  them. Needling Shot's recharge is `recharge-reset` on the server with
  no event (`effects.ts`); the bar reads the snapshot. Cut, correctly:
  there is nothing to draw and the bar already says it.
- **The handovers end in the renderer's cues.** The barb, the cut and
  the brand are `impact` art over 400 ms in the cue's own colour; after
  that the body's Crippled, Bleeding and Burning cues
  (`body-conditions.ts`) are the whole read, exactly as for a condition
  put on by a blade. No `onBody` art on this board.
- Nothing here reaches r+8. Reduced motion holds each beat at one frame
  for 300 ms; the smear follows the sprite.

## Out of scope

Marksmanship boards B and C. The card's cut holds, with one move: B is
the interrupting shots, Broad Head Arrow, Punishing Shot, Savage Shot,
Concussion Shot, Disrupting Shot, Disrupting Accuracy, and it should
take **Distracting Shot** and **Magebane Shot** with them, since the
interrupt beat (the arrow's strike keyed on `interrupted`) is one look
across all eight. C is the volleys and the preparations, Barrage,
Volley, Splinter Shot, Arcing Shot, Crossfire, Dual Shot, Forked Arrow,
Seeking Arrows, Read the Wind, Favorable Winds, Prepared Shot, Rapid
Fire, Determined Shot, Keen Arrow, Precision Shot, Marauder's Shot,
Sloth Hunter's Shot, Body Shot, Called Shot, and the rest; the volleys
want a second vocabulary (many smears from one draw) that B does not.
Also out: Expertise, Beast Mastery, Wilderness Survival, the
no-attribute shots, pets; the renderer's bow pose, projectile sprite,
gold star, condition cues, floats and lock layer themselves; sound and
mechanics.
