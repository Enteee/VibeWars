# Strength, the blows: signature study (Warrior slice, board A)

Part of #5273. Board A of the Warrior's Strength line: the eleven blows,
Power Attack, Bull's Strike, Protector's Strike, Griffon's Sweep,
Magehunter Strike, Body Blow, Leviathan's Sweep, Disarm, Counterattack,
Shield Bash and Headbutt. It is the first Warrior board, so it sets the
family language the later Strength, Axe, Hammer, Swordsmanship and
Tactics boards extend. The board is
[`5273-steel-blows-study.png`](5273-steel-blows-study.png), drawn by
`scripts/assets/5273-steel-blows-study.mjs` from
`scripts/assets/steel-study-vocab.mjs`; the doc is the reasoning and
the renderer notes.

The family's job: a skill blow must read as heavier than a plain swing,
and the conditional blows must show their payoff only when it really
happened. Every look here sits on top of what the renderer already
draws for a melee attack: the weapon pose through wind-up, strike and
recover (`weapon-pose.ts`), the gold star on an attack-skill hit
(`body-impacts.ts`), the lying pose of a knockdown (`lying-pose.ts`) and
the condition cues on the body (`body-conditions.ts`). None of those is
repainted.

## Family language

Steel is **the weapon meeting the body**. Everything happens on the line
of the swing, at chest height, in the plane between the two bodies, and
on the floor behind the foe where the weight lands. There is no
projectile and no travel: the beat before the blow is the wind-up the
renderer already poses, and the art is the blow itself, one frame. That
is the family's place in the set: Arcane floats at the head, Holy
strikes down from above onto the feet, Earth and Fire come up out of the
ground, Steel is at the chest and on the floor.

| Role       | Hex       | Where                                                            |
| ---------- | --------- | ---------------------------------------------------------------- |
| edge       | `#eef3f9` | the lit spine of every blade and arc                             |
| steel      | `#c4ccd6` | the blade's body, the fan, the kite's rim                        |
| iron       | `#4a4e58` | every outline, the stamp's band, the kite                        |
| iron dark  | `#262a31` | the chevron's point, the kite's edge                             |
| spark      | `#fff6d6` | the parry's and the guard's spark                                |
| wound      | `#c4242f` | the gash, on the renderer's stain `#7a1018`                      |
| energy     | `#79c0ff` | the glint, the client's Energy colour                            |
| elite gold | `#d4a72c` | the elite's hairline on the edge and the brow's rim              |
| brass      | `#e3b341` | the kite's boss only (the Warrior's profession colour)           |
| gold       | `#ffd23d` | the renderer's attack star, kept under the bite, never repainted |

Three shapes make a blow, and every row starts from them:

- **The edge** is the swing, drawn once. A translucent steel fan from the
  Warrior's shoulder sweeping over the foe, its outer arc the lit leading
  edge, iron-outlined: at game zoom the arc is the edge and the fan is
  what ties it to the body that swung. The heel is the hand side and the
  tip is where the blade stopped. It is 5.5 u wide at the heel and 0.8 at
  the tip. A low sweep squashes the fan flat at the feet.
- **The bite** is where the edge meets the body. The renderer's gold
  attack star first, then a lit chevron pointing the way the blow went,
  with an iron dot at its point. It sits at the chest; a sweep's sits
  8 u lower, Headbutt's at the head.
- **The stamp** is the weight. A flattened half-ring on the floor behind
  the foe, opening toward the Warrior: an iron-dark band with a pale
  steel rim on its outside, so a dark floor shows the rim and snow shows
  the band. It is flat and still; nothing rises off it, because rising is
  Earth's and Fire's. A blow draws it at 1, the heavy blows at 1.4, and a
  knockdown closes it into a full ring at 2.

The payoffs are drawn only from a real frame field, never from a number:

- **The fall** (`knocked`): the stamp at 2, a full ring, three iron ticks
  thrown off its far side; the body is the renderer's lying pose. Bull's
  Strike, the two sweeps when blocked, Shield Bash's trigger.
- **The wound** (`applied` holds `deep-wound`): the gash, a dark-red cut
  down the chest along the blow, lit on its upper lip, over the
  renderer's chest stain. Body Blow.
- **The parry** (`interrupted`): two blades crossing at the foe's hand,
  the foe's knocked wide, a six-point spark at the cross. Nothing at the
  head: that is Arcane's snap. Disarm.
- **The through** (`enchantments` on the hit is not empty): the brass
  enchantment ring stays whole and the edge notches it twice where it
  crosses, two lit ticks on the ring. Magehunter Strike.
- **The glint** (`energy`): a blue four-point star at the weapon hand and
  two motes into the chest. Counterattack.
- **The shield** (Shield Bash worn): a kite at the off hand, iron with a
  steel rim and a brass boss, 7 by 11 u. It is a shape on the body and
  never a ring, because the renderer's stance ring is pale steel at r+5
  and a shield must not read as a stance. **The guard** is its trigger:
  a six-point spark on the kite's face and three splinters.
- **The brow** (Headbutt): a gold-rimmed steel crescent over the
  Warrior's own head, lowering toward the foe through the cast.

Adrenaline is not on the client's frame (the gain event is dropped from
the wire and spending has none), so the family's "adrenaline" is weight:
the adrenal blows grow the stamp, never the edge. Body Blow is the first;
the Axe and Hammer boards hold to it.

## The eleven

Rows 1 to 11, each the wind-up, the blow, the payoff and the other case.
Costs, times and recharges are the catalog's at rank 12
(`catalog/warrior.ts`).

1. **Power Attack** (5e, 0 s, 3 s): +34. The baseline: the wind-up pose,
   then edge, bite and stamp. The 34 is the red float's. Blocked or
   missed: no hit, no impact, the renderer's word; every row's blocked
   case is this one except the two sweeps.
2. **Bull's Strike** (5e, 0 s, 10 s): +25 and a 2 s knockdown on a moving
   foe. The blow as Power Attack's with the foe still up for a frame,
   then the fall: the ring, the ticks, the lying pose. `knocked` is the
   whole read; it is true only when the foe was moving. A standing foe:
   the plain blow and nothing says why.
3. **Protector's Strike** (5e, 1/2 s, 6 s): +34 on a moving foe. The quick
   blow: a shorter edge with two speed lines at its heel, a lighter stamp.
   The payoff is cut: the client has no "was moving" and no amount, and
   the bonus is the skill's only effect, so the blow on a runner is the
   blow on a stander with a bigger red number.
4. **Griffon's Sweep** (5e, 0 s, 8 s): +17; blocked, the foe is knocked
   down and takes 29. The sweep: the fan flat at knee height, sloping
   down from heel to tip (it dives), the bite low. Blocked: the fan stops
   at the guard and the foe falls anyway, from the block's own `knocked`
   and `damage`, a hit the attack itself never made. Missed: nothing.
5. **Magehunter Strike** (elite, 5e, 1/2 s, 3 s): +21; cannot be blocked
   by an enchanted foe. The blow with the elite's gold hairline just
   inside the edge. On an enchanted foe: the through, the brass ring
   notched twice and the bite under it, whether or not a stance was up;
   the client sees the enchantment, never the block it would have made.
   No enchantment and a block: nothing.
6. **Body Blow** (7 adrenaline, 0 s): +34; a foe with Cracked Armor takes
   a 12 s Deep Wound. The heavy blow: the stamp at 1.4, the bite larger.
   On a cracked foe: the gash over the renderer's stain. A whole foe: the
   heavy blow alone.
7. **Leviathan's Sweep** (5e, 0 s, 8 s): Griffon's twin to the digit. The
   fan slopes up from heel to tip (it rises). The slope is the only thing
   that tells the two apart; at game zoom both read as "a sweep" and the
   bar says which.
8. **Disarm** (sword, 5e, 1/2 s, 20 s): interrupts; if it cut an attack
   short, the foe's attacks are disabled 2.4 s. The parry, with the bite
   under it (Disarm strikes for weapon damage, no bonus). The disable is
   the renderer's lock layer on the foe's bar, from `skill-disabled`
   (#5373); nothing of ours in the world. A foe not attacking: the plain
   blow, no parry.
9. **Counterattack** (5e, 0 s, 6 s): +29; if the foe was attacking, 5
   Energy. The riposte inside the foe's swing, then the glint the frame
   after. `energy` on the frame is true only when the foe was attacking,
   so the glint is the payoff's own read; its count is fixed at two
   motes. An idle foe: the blow, no glint.
10. **Shield Bash** (skill, 5e, 0 s, 20 s): with a shield, for 9.8 s the
    next melee blow is blocked and its attacker knocked down 2 s. A
    skill, not an attack, so its cast art plays: the kite raised between
    the bodies for a beat. Worn: the kite low at the off hand. The
    trigger: the foe's blow stops on the kite with the guard's spark, and
    the attacker falls, the slam under it; the kite goes with it. No
    shield in hand: nothing happens and nothing draws. Expired: the kite
    fades.
11. **Headbutt** (elite skill, touch, 10e, 3/4 s, 10 s): 88 damage, then
    the Warrior is Dazed 10 s. A skill with a touch, so its cast art
    plays: the brow lowering through the cast. The butt: the brow against
    the foe's head and the bite at head height, the one Steel mark at
    Arcane's height, steel and brief, no glow and no glass; the stamp at
    1.4 for 88. The price is the renderer's Dazed sparks on the Warrior.
    Interrupted mid-cast: the brow fades, nothing lands.

## Reads apart

At 1 px/unit, four impacts side by side (row 13). Steel is at the chest
and on the floor behind the foe: a blade and a stamp. Arcane is at the
head, pink slivers over a glow. Holy comes down from above onto the
feet. Fire comes up off the ground. No two share a height or a colour:
Steel's pale steel is the only cool grey in the set, and its one warm
mark, the gold star, is the renderer's.

Within the family: the fall is on the floor, the wound is on the chest,
the parry is at the hand, the through is on the ring, the glint is on
the Warrior. No two payoffs share a place, so a blow that pays twice
(Bull's Strike's fall under a Body Blow's wound cannot happen, but a
Shield Bash trigger on a Disarmed foe can) stacks without overlap.

## The stack

A Warrior in a stance (the renderer's pale steel ring at r+5), enchanted
(brass at r+3.25), hexed (the violet halo) and wearing Shield Bash: the
kite at the off hand is the only mark on the body itself, so it never
fights the rings. The edge, the bite and the stamp are all one-frame
impacts and stack with nothing. Nothing of ours reaches r+8: the health
bar, the cast bar and the hex halo stay clear.

## Floors

Row 12, the kit on the palest and darkest shipped floors.

- **Heavenly ground** `#e8dfc8`: pale steel on pale stone is the
  family's risk. The iron outline carries every blade and the stamp's
  dark band carries the weight; the lit rim all but vanishes and is not
  missed. The gash and the gold hold on their own.
- **Wet sand** `#878472`: the band is the mark, the rim a hint. The lit
  spine still separates from the sand because the iron outline sits
  between them.
- **Training Ground grass** `#353926`: the band sinks and the pale rim
  carries the stamp, the dark-decals rule from the #5273 QA. The gash
  needs its lit lip here.
- **The hall** `#3a3834`: the family's best floor. The rim draws the
  stamp whole, the slam's ticks read as thrown stone, and the edge is the
  brightest line on screen for its one frame.

## Reduced motion

One frame held 300 ms, no travel and no fade. The blow is edge, bite and
stamp; the fall is the ring and the lying pose; the parry is the cross
and its spark; the glint, the through and the wound are their marks held
the same way. The brow and the kite are stills already. Nothing on this
board shakes the camera or the body.

## For the renderer

Checked against `origin/main` `packages/game-core/src/skills/effects.ts`,
`packages/game-session/src/wire.ts`,
`apps/web/src/render/combat-feedback.ts`, `skill-signatures.ts`,
`cast-beats.ts` and `arena-scene.ts` on 2026-12-18.

- **No new wire and no render-only field.** Every payoff on this board
  keys on a field the hit or the frame already carries: `knocked` (from
  `knocked-down`), `applied` (from `status-applied`), `interrupted`
  (from `interrupted` and `attack-interrupted`), `enchantments` (read
  from the snapshot) and the frame's `energy` (from `energy-gain` on the
  caster). Nothing keys on an amount.
- **An attack's cast hook never draws.** `castGlow` returns nothing when
  the skill has an `attack` (`cast-beats.ts`), and the scene stops before
  the signature cast. So the nine attacks here have no cast beat: the
  wind-up is the renderer's weapon pose, and every look is `impact`,
  drawn over the strike pose. Shield Bash and Headbutt are skills with no
  `attack`, and their cast art plays: the kite raised, the brow lowering.
- **A blocked or missed attack makes no hit.** `skill-used` is still
  sent, but with no `damage` there is no hit and no impact unless the art
  sets `emptyTarget`; none here does. The renderer floats the word. The
  two sweeps are the exception by data, not by flag: the catalog's
  `onBlocked` sends `knocked-down` and `damage` on the foe, which make
  the hit, so the fall plays on a blocked sweep from real events.
- **The foe's state is not on the frame.** There is no "was moving", "was
  attacking" or "was enchanted" on a strike; `moving` and `castType`
  exist only on the worn frame. The conditional blows therefore key on
  their consequence: Bull's Strike on `knocked`, Counterattack on
  `energy`, Magehunter on the hit's `enchantments`, Body Blow on
  `applied`, Disarm on `interrupted`. **Protector's Strike is cut**: its
  bonus is its only effect and the client has neither the condition nor
  the amount, so the blow draws the same on a runner and a stander, and
  the board says so rather than faking a tell.
- **Adrenaline is cut.** `adrenaline-gained` is dropped from the wire and
  spending has no event; the only adrenaline the client sees is the
  skill bar's cost. Body Blow's wind-up has no mark for it and the heavy
  stamp stands in.
- **Disarm's disable** is `skill-disabled` events, which the lock layer
  on the foe's bar already reads (#5373). The parry keys on
  `interrupted`; a foe not attacking gives `interrupt-missed`, no hit of
  its own, and the attack's `damage` makes the plain blow.
- **Shield Bash** is `apply-status shield-bash` on the caster, so the
  worn kite is `onBody` for that status. The trigger is a `bearer-blocks`
  trigger whose `skillId` is `warrior.shield-bash`: an `impact` keyed on
  the skill with the offender as a hit carrying `knocked` from the
  trigger's `knocked-down`, and `attack-blocked` on the bearer, which
  makes no hit. `frame.caster` is the bearer, as Power Leech's trigger
  is logged with the status's caster. The status ends when triggered, so
  the kite goes with the impact.
- **Headbutt** is a `touch` skill with a `damage` effect and
  `caster-gains-status dazed`. The foe is the hit; the caster's Dazed
  makes no hit on its own frame (a status counts only on a touched body),
  so the impact draws nothing for the Warrior and the body's Dazed cue
  (`body-conditions.ts`) carries the price. The cast art plays for its
  3/4 s. Nothing knocks it down and nothing blocks a touch.
- **Headbutt's and Power Attack's damage** both float as the renderer's
  red number; the board draws no number of its own anywhere. Every
  `impact` that draws at the Warrior's hand (the glint, the guard, the
  brow) sets `casterBounds`.
- Nothing here reaches r+8. Reduced motion holds each blow at its one
  frame for 300 ms.

## Out of scope

Strength boards B (the stances: Sprint, Frenzy, Rush, Flail, Defy Pain,
the charges, Tiger, Berserker, Battle Rage, Dwarven, Burst of
Aggression, Primal Rage, Warrior's Endurance) and C (the signets, shouts
and skills: Dolyak, Strength, Stamina, Endure Pain, Lion's Comfort,
Warrior's Cunning, Flourish, Rage of the Ntouka, You Will Die, I Will
Survive, I Will Avenge You, I Meant to Do That); the other Warrior
lines; the renderer's weapon pose, lying pose, condition cues, floats and
lock layer themselves; sound and mechanics.
