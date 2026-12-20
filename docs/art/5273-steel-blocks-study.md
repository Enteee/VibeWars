# Tactics, the blocks: signature study (Warrior slice, board J)

Part of #5273. Board J opens the Warrior's Tactics line with the twelve
Tactics skills whose own status carries a `block`: Disciplined Stance,
Defensive Stance, Shield Stance, Soldier's Defense, Bonetti's Defense,
Wary Stance, Gladiator's Defense, Deflect Arrows, Auspicious Parry,
Riposte, Deadly Riposte and Protector's Defense. It is chained on board I
(the sword slashes,
[`5273-steel-slashes-study.md`](5273-steel-slashes-study.md)), H (the
sword bleeds, [`5273-steel-swords-study.md`](5273-steel-swords-study.md)),
G (the smashes on the fallen,
[`5273-steel-smashes-study.md`](5273-steel-smashes-study.md)), F (the
knockdowns, [`5273-steel-hammers-study.md`](5273-steel-hammers-study.md)),
E (the crits and sweeps,
[`5273-steel-sweeps-study.md`](5273-steel-sweeps-study.md)), D (the
wound chain, [`5273-steel-bleeds-study.md`](5273-steel-bleeds-study.md))
and the Strength boards A (the blows,
[`5273-steel-blows-study.md`](5273-steel-blows-study.md)), B (the
stances, [`5273-steel-stances-study.md`](5273-steel-stances-study.md))
and C (the signets,
[`5273-steel-signets-study.md`](5273-steel-signets-study.md)), and keeps
their format. The board is
[`5273-steel-blocks-study.png`](5273-steel-blocks-study.png), drawn by
`scripts/assets/5273-steel-blocks-study.mjs` from
`scripts/assets/steel-block-vocab.mjs`, which builds on H's
`steel-sword-vocab.mjs` (and through it on G's, F's, E's, D's and A's
vocabularies) and on B's `steel-stance-vocab.mjs` for the band. This doc
holds the reasoning and the renderer notes.

**The board.** `catalog/warrior.ts` has 30 skills with
`attributeId: "warrior.tactics"`, matching #5493's plan of "J Tactics
blocks 12; K Tactics stances/attacks 10; L Tactics shouts 8". J is the
twelve whose own status has a `block:` in `statuses/warrior.ts`, every
one in the file except Shield Bash's (`:333`, Strength, board A) and
Frenzied Defense's (`:377`, no attribute, board M). None has a signature
yet (`signatures/warrior.ts` ends with the hammer rows, `:136-141`). All
twelve are `target: "self"`, `activationSeconds: 0`, `area: undefined`,
`attack: undefined`: nine are `type: "stance"`, three are `type: "skill"`
with a `skill-effect` status (Riposte, Deadly Riposte, Protector's
Defense).

The family's job here: **the held guard.** Every one of the twelve is a
guard the Warrior (or, for Protector's Defense, its neighbour) wears, and
the one beat they share is board A's guard, the six-point spark and three
splinters, flaring on that body's `guardBeat`. J adds no beat for "this
status blocked": `attack-blocked` names neither the status nor the
attacker. It adds only the guards themselves and what a block _does_
where the server says so:

- **the guard mark** (the nine block stances worn): one small steel shape
  in B's band, the same shape at three places, and the shape alone names
  the stance;
- **the held point** (Riposte and Deadly Riposte worn) and **the shared
  guard** (Protector's Defense, on the Warrior and each adjacent ally),
  outside the band, since a skill-effect can sit beside a stance;
- **the answer** (Gladiator's Defense, Riposte, Deadly Riposte, Deflect
  Arrows): the trigger's own message, drawn on the attacker or the bled
  foes;
- **the gain** (Bonetti's Defense, Wary Stance): A's glint at the hand.

Everything else is reused unchanged: A's guard, bite, glint, kite and
elite hairline, B's band, taking ring, spend and fade, E's crit mark and
H's slash, lead-in and vein. Every look sits on top of what the renderer
already draws, and none of it is repainted:

- the stance band, a flat pale steel circle at r+1.25, its stroke
  r+0.5..r+2 (`body-rings.ts:68-69`), and the speed streaks behind a
  stanced body on the move (`body-rings.ts:209`);
- the weapon pose (`weapon-pose.ts`) and the shield in hand, an arc at
  r+3.5 on the facing's left, 45° to 105° off it
  (`arena-snapshot.ts:1211-1217`, `:1251-1270`; `body-painter.ts:309`);
- the "block" float and the block sound
  (`apps/web/src/ui/combat-readouts.ts:86`);
- the Bleeding cue (`body-conditions.ts`), the crit tint and slide
  (`combat-feedback.ts`), the status icons and the floats.

**Slices.** The twelve split six and six, as the card suggests: J1 rows 1
to 6, **the worn guards**; J2 rows 7 to 12, **the guards that answer**.
See [Slices](#slices).

## Family language

Row 0: the guard mark at 2.6x, the flare on a block, the held point and
the shared guard beside a stance, and the counter.

| Role       | Hex       | Where                                                                     |
| ---------- | --------- | ------------------------------------------------------------------------- |
| steel      | `#c4ccd6` | every guard shape, the held point, the bracket, the thrust, the cut       |
| edge       | `#eef3f9` | the lit outer edge of every shape, A's splinters                          |
| iron       | `#4a4e58` | every outline, the cross-guard, the bracket's casing                      |
| iron dark  | `#262a31` | the lens's pupil                                                          |
| spark      | `#fff6d6` | A's guard spark                                                           |
| elite gold | `#d4a72c` | A's hairline on the lozenge, the hook and the counter                     |
| brass      | `#e3b341` | the buckler's boss (A's shield boss)                                      |
| wound      | `#c4242f` | Deadly Riposte's bead, the deflection cut's lip                           |
| energy     | `#79c0ff` | A's glint, the gain                                                       |
| pale steel | `#dfe7f1` | the renderer's stance band and B's taking ring, drawn here, never painted |

J ships no new hex: every colour is A's or the renderer's. The shield
arc's `#d7dee8` and `#0b0f14` (`body-painter.ts:33`,
`arena-snapshot.ts:832`) and the Bleeding drop are drawn only as
context.

**The places.** A body wears marks at three places in B's band: the right
and left flanks, each 0.3 rad above level, and the bottom. Each guard
shape is centred at r+1.85 and fits r-1..r+4.8 and 6 u along the band,
iron-outlined steel lit on its outer edge, like B's marks. Three places
because one may sit under the renderer's shield arc or A's kite (both
move with the facing, and either covers one place at most); the top
sector stays free, as on B (Arcane's charms, `arcane-tempo.ts`, and Monk
4A's crescents live there); the diagonals stay free for B's plate. The
flanks sit 0.3 rad high so a flare on them clears an attacker's bar band
when it stands due south at melee range (row 17). Outside the band:

- **the held point** lies level on the weapon hand's side, past the flank
  guard, from r+5.6 to r+11.6, 4.5 u above the centre: a short steel
  blade, point out, an iron cross-guard at its root. A's kite is at the
  off hand, so the two never meet;
- **the bracket** lies under the feet at r+5.8, ±0.55 rad round straight
  down, past the band and the brass ring (r+2.5..r+4), its ends turned
  up.

The nine shapes (row 14's key): **stud** (Disciplined, square), **wedge**
(Defensive, a point out), **buckler** (Shield, a round targe with a brass
boss), **bars** (Soldier's, two radial bars), **bell** (Bonetti's, a
fencer's dome), **lens** (Wary, an almond with an iron pupil),
**lozenge** (Gladiator's, a long diamond, gold-haired), **slant**
(Deflect, a bar laid across at a lean) and **hook** (Auspicious, a thin
crescent wrapping the band, gold-haired). Square, pointed, round,
doubled, domed, almond, long, leaning and curved: each a different
outline. **That is a study-zoom read only.** At game zoom (1 px/unit,
row 14's second panel) each shape is a 2-3 px nub on the ring: stud,
lens, bell and lozenge cannot be told apart, and a J guard reads only as
"a guard", three nubs on the band, and only just apart from B's plate
and from the bare stance ring. Which stance is worn is the status
icon's to say, as it already is.

**The shared beats.**

- **The flare** (`guardBeat`): A's guard, unchanged, its spark on one
  place and its splinters outward along it, 250 ms
  (`GUARD_BEAT_SECONDS`, `guard-beats.ts:23`). It takes the place nearest
  the facing whose spark and splinters clear every body's bar band (r+8
  up 16 u, the bar's half width either side, as H holds it); none if no
  place clears, and the float and sound carry the block. Every J guard on
  the body flares at once: the stance's place, the held point's root, the
  bracket. It never aims at an attacker (the event names none,
  `holy-guard.ts:16`) and never says which status took the roll.
- **The gain**: A's glint at the weapon hand, two motes into the chest,
  on the trigger message's `energy`, with `energyOnly`.
- **The answer**: the counter (A's bite after a thrust, from H's lead-in),
  H's slash for the Ripostes, the deflection cut for Deflect Arrows.
- **The break** (Auspicious Parry, Riposte, Deadly Riposte): a one-shot
  guard ends in the frame of its own block; the end reads `brokeOn` and
  draws the flare on the mark with the mark at half, gone in 250 ms, no
  fade after.
- **The other ends** are B's: the spend (`spentBy`, the mark thrown
  forward with a spark) for a stance the Warrior's own skill ends, the
  300 ms fade for one that runs out.

### Beside boards A to I

- **The guard mark against B's plate and teeth:** three small shapes at
  the flanks and the bottom, where the plate is four wide iron plates on
  the diagonals and B's teeth stand off the front toward the facing. A J
  guard never stands toward the foe, so it never reads as a stance that
  hits.
- **The guard mark against A's kite and the shield arc:** in the band and
  round the body, where the kite is a big pointed shield at the hand and
  the renderer's arc lies at r+3.5 on the facing's left. Shield Stance's
  buckler is round and small; the kite stays Shield Bash's.
- **The flare against Monk 4A's arcs and Ranger F's fan:** A's white-gold
  spark and steel splinters on a flank or at the bottom, where the Monk's
  guards are soft gold crescents on the top rim that brighten whole, and
  Ranger F's fan is green vanes across the band's front.
- **The counter against A's parry and H's turned blade:** a lead-in and a
  short thrust ending on A's bite at the attacker's near rim, where A's
  parry is two blades crossing at the foe's hand with a spark and H's
  turned blade is a slash stopped on A's spark and glancing off.
- **The Ripostes against H's and I's slashes:** the same stroke. A
  Riposte is H's slash, Deadly Riposte H's slash with H's vein; what tells
  them apart is the Warrior's held point breaking in the same frame.
- **The deflection cut against I's splash cut and blade ring:** short and
  kinked with a red glance, no teeth on the Warrior, where I's splash cut
  is one straight steel blade flattened to level and Hundred Blades wears
  six teeth on the Warrior's rim.

## The twelve

Rows 1 to 12, each taken, worn or the block, the block or the answer, and
the end or the other case. Costs, times and numbers are the catalog's at
rank 12 (`catalog/warrior.ts`). All twelve are instant self skills, so
the cast is the take, as on B. No amount ever changes a mark: 75% and
100% blocks look the same.

1. **Disciplined Stance** (5e, 15 s, `:581`; status `:152-157`): 75%
   block, +10 armor, ends on an adrenal skill. _Taken_: the stud with B's
   pale ring, 150 ms. _Impact_: none of its own. _On-body_: the stud; on
   `guardBeat`, the flare. _End_: B's spend on `spentBy` (the adrenal
   skill's own message), B's fade on running out. The +10 armor is in the
   float.
2. **Defensive Stance** (5 adrenaline, 8 s, `:3708`; `:436-449`): 75%
   block, adrenaline when it ends. The wedge. Melee or arrow, one flare.
   _End_: the fade. Its `on: "ends"` trigger is an `adrenaline-gain`
   only, dropped on the wire (`wire.ts:481-483`), so that message is not
   sent. Cut.
3. **Shield Stance** (5e, 15 s, `:2229`; `:349-353`): only with a shield
   on use (`caster-holds-shield`, `:2256`), 75% block, damage cut per
   Strength rank (`damageReductionPerRank`, no event). The buckler, under
   the renderer's shield arc at one place at most. With Shield Bash worn
   too, A's kite stands at the off hand over the band; each flares on its
   own (the kite by `KITE_WORN`'s break, `steel-blows.ts:581-600`). No
   shield on use: no status, nothing of ours.
4. **Soldier's Defense** (5e, 15 s, `:3675`; `:419-431`): 75% block only
   while under a shout or chant (`blockWhileUnder`, `:422`); a strike of
   adrenaline per block. The bars, **dim at 40% while `worn` holds no
   shout or chant, lit while it does** (decision 3). The per-block strike
   is dropped on the wire, so its trigger message has no event left and
   is not sent. Cut: the flare carries it. With no shout or chant, swings
   land and nothing flares.
5. **Bonetti's Defense** (8 adrenaline, `:479`; `:97-109`): 75% block of
   melee and projectiles, +5 Energy per blocked melee attack, ends on any
   skill. The bell. A blocked melee attack: the flare, and the trigger's
   own message under `warrior.bonettis-defense`, an `energy-gain` on the
   Warrior with no hit, so A's glint at the hand with `energyOnly`. At
   full Energy no gain comes and nothing glints. A blocked arrow: the
   flare alone. _End_: B's spend on `spentBy`.
6. **Wary Stance** (10e, 10 s, `:3641`; `:399-414`): blocks every attack
   skill (`chance: 1`, `attackSkillsOnly`), never a plain swing; a strike
   and 5 Energy per block; ends on any skill. The lens. An attack skill
   blocked: the flare and the glint (the strike is dropped). A plain
   swing lands: the red float, no flare. "An attack skill" is the
   server's. _End_: B's spend.
7. **Gladiator's Defense** (elite, 5e, 20 s, `:547`; `:138-149`): 75%
   block; a blocked melee attack deals the attacker 29
   (`bearer-blocks-melee`, `target: "offender"`). The lozenge with the
   hairline. A melee block: the flare, and the trigger's own message
   under `warrior.gladiators-defense`, one hit on the attacker with
   `damage`, `frame.caster` the Warrior: **the counter**, H's lead-in from
   the Warrior's hand to the near rim's entry, a short level thrust and
   A's bite at 1, gold-haired, no run-out past the body. `critical`: E's
   mark at the bite. A blocked arrow sends no trigger: the flare alone. A
   dead or invulnerable attacker takes no hit and draws nothing
   (`struck`, `steel-blows.ts:148-150`).
8. **Deflect Arrows** (5 adrenaline, 12 s, `:513`; `:113-134`): 75%
   block; a blocked projectile splashes Bleeding 13 s on adjacent foes
   (`splash`, `AREA_ADJACENT`). The slant. A blocked arrow with foes
   adjacent: the flare, and the trigger's message under
   `warrior.deflect-arrows`, one hit per foe with `applied` bleeding (a
   non-caster `status-applied` makes the hit, `combat-feedback.ts:400-402`):
   **the deflection cut** on each, a short kinked cut on the near rim
   aimed from the Warrior, a red lip on its glance. No foe adjacent: no
   message, the flare alone. A blocked melee attack: the flare alone. No
   `area` on the message, so no ring on the floor; the renderer's
   Bleeding cue is not repainted.
9. **Auspicious Parry** (elite, 1 adrenaline, 2 s, `:3742`; `:453-470`):
   the next attack is blocked (`chance: 1`, `endsAfterAttacks: 1`); an
   unblockable one still spends it; 1 to 4 strikes of adrenaline on its
   end. The hook with the hairline. **The break**: the frame with
   `attack-blocked` already has the status in `OnBodyEnd`, so the end
   reads `brokeOn` and draws the flare on the hook, the hook at half and
   gone, no fade after. An unblockable attack spends it with no
   `attack-blocked`: `brokeOn` false, the plain fade. The end's strikes
   are dropped: cut.
10. **Riposte** (4 adrenaline, `:2045`; `:264-277`): only with a sword on
    use (`caster-wields sword`, `:2073`); the `skill-effect` blocks the
    next melee attack (`chance: 1`), strikes the attacker 68, ends when
    triggered. Its trigger is `bearer-blocks` with `blocked: "melee"`, so
    any status's melee block fires it, the stance's included. _Taken_ (the
    use, `onCaster`): the held point arrives with a small lit spark.
    _On-body_: the held point beside any stance. _The break_: every guard
    on the body flares together, the point at half and gone (`brokeOn`), and
    the trigger's own message under `warrior.riposte` lands: H's slash
    through the attacker and A's bite at 0.8. `critical`: E's mark at the
    slash's bite. No sword on use: no status, nothing worn.
11. **Deadly Riposte** (5e, 10 s, `:2079`; `:280-296`): as Riposte, the
    attacker struck for 75 and Bleeding 21 s. The held point with a red
    bead at its tip. The break: as Riposte, H's slash and, on `applied`
    bleeding, H's vein along it, A's bite; the renderer's Bleeding drop
    follows. Run out: the fade.
12. **Protector's Defense** (5e, 30 s, `:3951`; `:479-488`, `:490-498`):
    the Warrior's `skill-effect` projects an aura (`projectsAura`,
    `excludesSource`) that gives each adjacent ally
    `protectors-defense-block` (75% block); it ends if the Warrior moves
    (`endsWhenBearerMoves`). _Taken_: the bracket under the Warrior with a
    small spark, and the lighter bracket under each ally. _On-body_: the
    brackets; on an ally's own `guardBeat`, the flare on its bracket,
    splinters down, or to the facing's side when down would enter a
    neighbour's bar band. The Warrior's bracket stays still: the block was
    the ally's. _End_: the Warrior moves, the status and the aura end,
    every bracket on B's fade. The allies' bracket needs the render-only
    walk below (decision 4).

## Reads apart

Row 14. The nine shapes as a key at 2.6x on the bottom place, where
they hold apart. Then the same read at 1 px/unit, honestly: a J guard
against B's plate (Defy Pain) and the bare renderer stance ring, where
the J guard's three nubs read as "a guard", distinct from the bare ring
but only just; four J shapes side by side (stud, lens, bell, lozenge),
which do not hold apart at that zoom; and the J flare against A's kite,
a Monk's crescent and Ranger F's fan, five places on five bodies that
do. Then the counter against A's parry and H's turned blade, and the
deflection cut against I's splash cut with Hundred Blades worn. At game
zoom the place or the stroke tells the board and "a guard" from "a
stance"; the shape tells the skill only at study zoom, and the status
icon carries it in game.

## The stack

Row 15, the card's scene. A Warrior due south of a foe, in Disciplined
Stance, wearing Riposte and a Monk's Guardian (the brass ring and the
gold crescent on the top rim), blocks the foe's sword: the stud's flare
and the held point's flare on the weapon hand's flank, the Guardian's
arc brightening on top, all together; the point goes at half; Riposte's
counter, H's slash and A's bite, lands on the foe. None names the
blocker. Beside it at 1 px/unit: a Warrior in Deflect Arrows blocks an
arrow with two foes adjacent, each taking a deflection cut; an ally in a
Warrior's Protector's aura blocks a swing, its own bracket flaring to
the side, the Warrior's still. Then the 4v4 at game zoom: Bonetti's
glinting, Protector's on one ally, Gladiator's countering. Each guard
there is a 2-3 px nub that reads as "a guard", barely, never which one;
every counter stops at its foe's rim, its lead-in clear of every bar.

## Floors

Row 13, the kit (the stud flaring, the bell with the held point,
Gladiator's counter, the bracket) on the Heavenly act tone, coast wet
sand, Training Ground grass and the hall. Every shape carries its iron
outline, so on the pale floors the guards read by their outline and on
the dark ones by their steel face and lit edge. A's spark is the faintest
thing on the Heavenly floor; its splinters and the iron of the shape
under it carry it. The buckler's brass and the red bead are the only
warm notes.

## Reduced motion

Row 15: one frame held 300 ms, as on boards A to I. The flare is the
spark and splinters still; the answer the thrust or the slash and the
bite; the dim bars are a state, not a motion. B's taking ring is cut; a
one-shot's break is one frame, the flare with the mark at half.

## Slices

- **J1, the worn guards** (6, rows 1 to 6): Disciplined Stance,
  Defensive Stance, Shield Stance, Soldier's Defense, Bonetti's Defense,
  Wary Stance. `onBody` (the guard mark, Soldier's dim from `worn`), the
  flare on `guardBeat`, B's spend and fade, and the glint as an
  `energyOnly` impact for Bonetti's and Wary. It needs nothing that is
  not on `origin/main`: A's guard and glint (`steel-blows.ts`) and B's
  taking ring, spend and fade (`steel-stances.ts:137-141`, `:417-430`)
  have shipped.
- **J2, the guards that answer** (6, rows 7 to 12): Gladiator's Defense,
  Deflect Arrows, Auspicious Parry, Riposte, Deadly Riposte, Protector's
  Defense. The trigger impacts (the counter, H's slash and vein, the
  deflection cut, E's crit mark), the one-shot breaks on `brokeOn`, the
  held point and the shared guard, and the render-only `ownStatusesOf`
  walk for the allies' bracket. It needs H1 (#5588) on `origin/main`
  first, which ships H's slash, lead-in and vein; it follows J1, which
  lands the guard mark and the flare it reuses.

## For the renderer

Checked against `origin/main` (a4be2f3d6d) on 2026-12-20:

- `packages/game-core/src/skills/effects.ts`, `skills/status.ts`,
  `skills/statuses/warrior.ts`, `skills/catalog/warrior.ts`,
  `skills/triggers.ts`, `skills/weapon-attack.ts` and
  `match/simulation.ts`;
- `packages/game-session/src/wire.ts`, `p2p.ts` and the hosts
  (`match-host.ts`, `apps/web/src/training/local-connection.ts`);
- `apps/web/src/render/combat-feedback.ts`, `guard-beats.ts`,
  `skill-signatures.ts`, `holy-guard.ts`, `steel-blows.ts`,
  `body-rings.ts`, `body-conditions.ts`, `arena-scene.ts`,
  `arena-snapshot.ts`, `body-painter.ts` and `signatures/warrior.ts`.

- **The block is a join, not a field.** `attack-blocked` carries only
  `targetId` (`effects.ts:286`; pushed on the blocker in the attacker's
  message, `weapon-attack.ts:1435-1436`, `:1727-1728`; on the wire with
  `targetId` only, `wire.ts:469`, `:590`). `GuardBeats.add` keeps a
  250 ms beat per body (`guard-beats.ts:37-40`, called at
  `arena-scene.ts:2444`), handed to every worn look as
  `OnBodyFrame.guardBeat` (`skill-signatures.ts:530`, set at
  `arena-scene.ts:6202`, `:6228`). Every J `onBody` flares on it; nothing
  keys on a guessed swing landing. Which status took the roll is the
  server's (`blocks`, `weapon-attack.ts:540-590`; `recordBlock`,
  `status.ts:3472-3484`). A `blockedBy` on `attack-blocked` would name
  it: a developer's card, not this study's, and not needed (decision 1).
- **No attacker on the event.** The flare cannot aim
  (`holy-guard.ts:16`): it takes the place nearest `facing` that clears
  every bar band. The attacker exists only on the trigger messages.
- **The trigger messages.** `triggers.ts:340-344` fires the `blocked`
  case with `change.offenderId`; each returns
  `{ sourceId, skillId: trigger.skillId }` (`:659-668`), `sourceId` the
  status's source, the Warrior; `#logFired` (`simulation.ts:7212-7225`)
  logs it with `cause: "skill"`, and `wire.ts:609` maps the source to
  `casterSessionId`. So on Gladiator's, Riposte's, Deadly Riposte's,
  Deflect Arrows', Bonetti's and Wary's messages `frame.caster` is the
  Warrior, as on A's Shield Bash trigger.
- **Messages that never arrive.** Defensive Stance's end, Soldier's
  Defense's and Wary Stance's per-block strike and Auspicious Parry's
  end strikes are `adrenaline-gain` only; `adrenaline-gained` is dropped
  (`wire.ts:481-483`) and a message with no events left is not sent.
  Cut.
- **The gain.** Bonetti's and Wary's messages carry an `energy-gain` on
  the Warrior: no hit, the frame's `energy` set
  (`combat-feedback.ts:410-411`), so the art sets `energyOnly` to play
  at the caster (`playsAtCaster`, `:214-221`; `skill-signatures.ts:472`),
  anchored at the Warrior (`arena-scene.ts:5199-5205`, `strikeAnchor`
  `:10709-10711`; an `area` would move it, and these have none). At full
  Energy no event comes.
- **The one-shot ends.** Auspicious Parry is spent in the _foe's_ attack
  message (`weapon-attack.ts:600-603`, `status-expired` next to
  `attack-blocked`; `simulation.ts:10259-10270`), so `SpentEnds.add`
  (`guard-beats.ts:163-173`) records the foe's attack skill as `spentBy`,
  or `endedBySwing` for the foe's plain swing. Riposte's and Deadly
  Riposte's `status-expired` is pushed by the trigger itself
  (`triggers.ts:656-658`), so `spentBy` is the Ripostes' own id. Neither
  means what #5476 and #5485 built them for (the bearer's own skill or
  swing). **The three one-shot ends key on `brokeOn` alone**
  (`holy-guard.ts:433-436`, a "blocked" beat under 0.25 s old), as A's
  `KITE_WORN` does (`steel-blows.ts:596`), and ignore `spentBy` and
  `endedBySwing`; an unblockable spend is the plain fade. The six
  multi-block stances keep B's ends on `spentBy`.
- **Soldier's Defense's shout.** `OnBodyFrame.worn` is every status id on
  the body, sorted (`skill-signatures.ts:537-540`; `arena-scene.ts:6230`).
  `findStatusDefinition(id)?.category` is `"shout"` or `"chant"`
  (`status.ts:3115`), already imported (`skill-signatures.ts:8`). Key on
  the status's category, not the skill's type: the two can differ.
- **Deflect Arrows has no `area`.** The trigger sets no `logsArea`
  (`status.ts:2440-2446`), so the message has none and plays at the first
  creature hit. Key the cut on the hits alone, one per bled foe, aimed
  from the Warrior. A ring on the floor would need `logsArea` on the
  trigger: a developer's card, cut here.
- **Protector's Defense's allies: a render-only change.**
  `protectors-defense-block` is on the wire: the simulation collects the
  living bearers of a status with `projectsAura`
  (`simulation.ts:3553-3567`) and projects it onto allies in reach, the
  source excluded (`:3593-3613`, through `statuses.project()`,
  `status.ts:4086-4121`), so it sits in the ally's `statuses.active` and
  is sent (`match-host.ts:1623` `wireStatuses`;
  `local-connection.ts:142`). It can be dropped past
  `MAX_WIRE_STATUSES` (32, `p2p.ts:156`) by the skill-effect rank
  (`wire.ts:98-117`); then the ally simply shows no bracket. But
  `ownStatusesOf` (`skill-signatures.ts:781-813`) walks only the skill's
  effects (`apply-status`, `maintain-status`, `caster-gains-status`, a
  ground aura's `statusId`, nested trees) and never a status's
  `projectsAura`, so `ON_BODY_SKILL` (`:816-824`) maps only
  `protectors-defense`. **J2 extends `ownStatusesOf` to also walk a found
  status's `projectsAura` from the catalog** the client already has; the
  `onBody` art then tells the Warrior's bracket from the ally's by
  `frame.statusId`. No wire field. Without it, only the Warrior's bracket
  draws (row 12, third panel).
- **`casterBounds`** (`skill-signatures.ts:438`, #5403): Gladiator's
  Defense, Riposte and Deadly Riposte draw H's lead-in from the Warrior's
  hand; Deflect Arrows aims its cuts from the Warrior; Bonetti's and Wary
  draw the glint at the hand (A's `handBounds`). Each sets it.
- **Nothing reaches r+8 over any body**, the health bar line, in any
  direction (#5549). Row 16 asks it the hard way with each body's line
  dashed: Gladiator's and Deadly Riposte with the attacker due north of
  the Warrior, Deflect Arrows at 1 px/unit with a bled foe on every side,
  and Protector's Defense with six allies round. Row 17 puts the attacker
  due south at melee range, where its bar band covers the Warrior's lower
  half. The guard marks lie in the band (to r+4.8); the flare takes only
  a place whose spark and splinters clear every band, the flanks sitting
  0.3 rad high for exactly the due-south case, and is left out when none
  clears; the held point lies level 4.5 u above the centre and flares
  outward; the counter and the Ripostes use H's lead-in, which steps
  round every band, and run at the chest; the deflection cut flattens
  toward level, then steps to the waist and the knee, until it clears;
  a bracket whose feet stand in another body's band is left out.
- **Dead or invulnerable attackers** take no `damage`, so no hit and
  nothing draws (`struck`, `steel-blows.ts:148-150`).
- **Where the art sits.** Twelve entries in `signatures/warrior.ts` after
  the hammer rows: nine stances as `onBody` keyed on their status ids,
  six with an impact (Bonetti's and Wary's glint, Gladiator's counter,
  Deflect Arrows' cuts, the Ripostes' slash); Riposte, Deadly Riposte and
  Protector's Defense with `onCaster` and `onBody`. The art sits on the
  stance band, the streaks, the weapon pose, the shield arc, the block
  float and sound, the Bleeding cue, the crit tint and slide, the status
  icon and the floats, and paints none of them.
- **Cuts (decision 6):** which status blocked, the attacker on the
  flare, every adrenaline beat, Deflect Arrows' floor ring, and every
  amount: 75% or 100%, 29, 68, 75, the +10 armor, the damage cut, the
  seconds, the Energy.

## Decisions

1. **The held guard.** The Monk 4A join: every worn J guard flares A's
   spark and splinters on `guardBeat`, all guards on the body together,
   never claiming which status blocked; no `blockedBy`. Ranger F's cut
   stays right for its fans, which are speed marks; every J mark is a
   guard and nothing else, so the flare never lies.
2. **The answers.** Gladiator's: A's bite on the attacker after H's
   lead-in and a short thrust, gold-haired. The Ripostes: H's slash and
   A's bite, Deadly Riposte adding H's vein on `applied` bleeding.
   Deflect Arrows: one short kinked cut per bled foe from the Warrior,
   no floor ring. No amount scales any of them.
3. **Soldier's Defense:** the bars at 40% while `worn` holds no shout or
   chant, lit while it does.
4. **Protector's Defense:** the Warrior's bracket plus a lighter one on
   each ally, through the render-only `ownStatusesOf` walk of
   `projectsAura`. The aura status is on the wire, so the allies' mark is
   drawn, not cut.
5. **The gain:** A's glint, `energyOnly`, for Bonetti's and Wary only;
   nothing for any adrenaline.
6. **Weights and elites:** every mark's weight from the skill id; the
   elite hairline on Gladiator's Defense (the lozenge and the counter)
   and Auspicious Parry (the hook) only; 75% and 100% blocks look the
   same.

## Open points for the architect

- **The nine shapes are a study-zoom read only.** At game zoom each is a
  2-3 px nub, and the board reads only "a guard" (row 14); the status
  icon carries which stance. The alternative would be bigger or simpler
  marks, but the band (r+0.5..r+2) and the r+8 line leave no room for
  them: a mark big enough to read at 1 px/unit would leave the band and
  reach a neighbour's bar band. The study keeps the small shapes for the
  close read and the replays, and leaves the name to the icon.

- **One flare place, not the whole guard.** The card allows the flare
  "whole, or toward facing". The study takes one place, the nearest the
  facing that clears every bar band, because three sparks on one body
  would bury the shape under them and two of the three often sit in a
  neighbour's band. Recommended.
- **The flanks 0.3 rad above level.** Level flanks would put any flare's
  spark in an attacker's bar band when it stands due south at melee
  range (row 17), leaving the commonest frontal block with no flare. The
  raised flanks still sit 0.49 rad off B's plate diagonals.
- **Deadly Riposte's bead.** The card asks only that the answer add the
  vein; the study also puts a red bead on the worn held point, so the two
  Ripostes read apart before the block. Drop it if one worn look is
  wanted for both.
- **Which slice the glint lands in.** Bonetti's and Wary's glint is an
  impact, the only one in J1; it could move to J2 with the other
  trigger impacts and leave J1 pure `onBody`. The study keeps it in J1:
  it needs nothing J2 adds.

## Out of scope

- Boards A to I and their slices (#5451, #5485, #5490, #5502, #5503,
  #5524, #5525, #5538, #5539, #5549, #5553, #5554, #5573, #5574, #5588,
  #5589, and board I's, not yet cut).
- Tactics board K, stances and attacks (10): Healing Signet, Balanced
  Stance, Steady Stance, Soldier's Stance, Soldier's Speed, Thrill of
  Victory, Desperation Blow, Soldier's Strike, Drunken Blow, Shove.
- Tactics board L, shouts (8): Watch Yourself!, "Charge!", Victory Is
  Mine!, "Retreat!", "Shields Up!", To the Limit!, "Fear Me!", "None
  Shall Pass!".
- No attribute M (#5493's plan), including Frenzied Defense, whose block
  (`statuses/warrior.ts:373-379`) may reuse J's guard there.
- A `blockedBy` on `attack-blocked`, `logsArea` on Deflect Arrows, or any
  other game-core or wire change.
- The renderer's own pieces: the stance band and streaks, weapon pose and
  shield, "block" float and sound, crit tint and slide, condition cues,
  status icons, lock layer and floats; Monk 4A's guard arcs.
- Study "intent" and adrenaline beats, sound, mechanics and game code.
  Player docs: none.
