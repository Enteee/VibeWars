# Steel daggers study: Dagger Mastery board B, the duals

Study for #5273's Assassin slice, board B: the six Dagger Mastery attacks
whose chain role is `dual`, and the two Dagger Mastery elites that are not
attacks, Fox's Promise and Flashing Blades. It is the second Assassin
board and stacks on board A (`5273-steel-daggers-study.md`, the chain) as
Warrior B stacked on Warrior A: it takes A's thrust, shadow, landing and
band rules unchanged, draws the chain's third step that A named and drew
once as a reference, and adds only what the dual and the two elites need.
It is a study: a doc, a board and the script that regenerates both;
nothing here is in the game yet (`apps/web/src/render/signatures/assassin.ts`
is an empty table).

- Board: `5273-steel-duals-study.png` (PNG_DIMS, PNG_KB KB), drawn by
  `scripts/assets/5273-steel-duals-study.mjs` at 2 px/unit (bodies
  28 px), with close-ups at 2.6x and game-zoom panels at 1 px/unit.
- Kit: `scripts/assets/steel-dual-vocab.mjs`, stacked on A's
  `steel-dagger-vocab.mjs` (and through it the Warrior's whole kit) and on
  Warrior J's `steel-block-vocab.mjs` for the one guard flare it borrows.
  It changes nothing it borrows.
- Skills: `packages/game-core/src/skills/catalog/assassin.ts`, line
  numbers from `origin/main` `c801aec9a0` (the same as the issue's
  `23cac69668` and A's `4d081cbd52`).

The epic's Steel line is "white steel, motion blur, … assassin shadow".
Board B spends all three twice: two blades, two blurs, two shadows, one
landing. The elites are the dagger's state, not a step: a promise that
breaks on a miss, and a guard that stands only while she attacks.

## Family language

The Assassin hits in sequence. A set the first two steps: **the lead
opens, the off-hand answers**. B sets the third: **the dual spends what
the answer closed, with both hands at once.** The family's job on this
board is that a dual reads as two blades at once, apart from a lead, an
answer, a plain stab and the renderer's plain double strike, at game zoom
and from real events. Each dual has A's four beats: the wind-up is the
renderer's pose (Exhausting Assault's 1/2 s has no cast art,
`cast-beats.ts:65`, as A decided for Black Mantis Thrust); the thrust is
ours, from both hands; the land is the renderer's star and, on a count of
two, our second; the payoff is an earlier board's mark, or nothing. Each
elite has three: the cast is the renderer's glow or nothing, the worn
look is ours, and the end or the flare is ours.

- **The dual's thrust** (every dual's land). A's thrust twice: from the
  main hand (A's `hand`, 0.55 rad right of the line, the high side on
  screen) and from the off hand (A's `offHand`, 0.75 rad left, the low
  side), both at full stretch with their blur, both tips at **one
  landing**, A's chest point turned out of any band once and shared.
  Under each, A's shadow: the blade and its travel dropped 2.8 u down the
  screen, charcoal `#24262e`, rimmed in A's edge. The two shadows
  converge on the floor under the blades: at game zoom that pair of dark
  streaks is the dual's first read. No notch, no latch: the dual is not an
  opening and not an answer.
- **The land.** The renderer's gold star at the rim, as on every hit. And
  **the second star**: the same star again, ours, 5 u further out along
  the landing's normal, when the targeted hit's `damage` counts 2. One
  star, one strike; two, both. The frame counts the strikes that landed
  (`signatureStrikeOf` counts `damage` events per body) and never says
  which hand's did, so the blades are always both and only the stars
  count. The stars sit on the landing's normal, below the band's line by
  construction, and the second is left out where it would cross one.
- **The role is the skill's.** `getSkill(id).attack.chain.role === "dual"`
  is catalog data, the same on every client. Both hands are drawn whatever
  the pose did: a dual is a `cause: "skill"` message and the renderer's
  pose stabs once for it (the second stab is the wire's `doubleStrike`
  flag, allowed only on weapon messages, `p2p.ts:3339-3340`), so our two
  blades do not fight a two-stab pose. They sit between the bodies where
  the pose's daggers are 9 u sticks at the hip, as A found for the lead.
- **The payoffs** are marks earlier boards own, keyed on the hit's own
  fields: A's **spokes** for Death Blossom's splash, the shadow thrown flat
  to each hit the frame lists, with a star where each arrives and a second
  when that neighbour's own count is 2; A's **slam** under the foe on
  `knocked` (Horns of the Ox, Trampling Ox), beneath the renderer's lying
  pose; A's **parry** at the foe's hand on `interrupted` (Exhausting
  Assault); E's **crit flash** at the landing on `critical`.
- **The pledge** (Fox's Promise worn). The two rest daggers at the hips
  cast their shadows on the floor: A's shadow, in A's place under each
  blade, as `dagger` holds it reversed along the forearm, dropped 2.8 u
  and squashed to half height, charcoal with the edge rim and the elite's
  gold thread along the rim's long side. The blades promise to land. It is
  an `onBody` look over the renderer's brass enchantment ring, drawn as
  ground art. **The break**: when the frame's `spentBy` names her attack
  skill or `endedBySwing` is set, each shadow is cut across the middle and
  its halves part along the blade with a spark at the cut, 250 ms, going.
  A run-out sets neither and takes the plain 300 ms fade. No fox figure: a
  shape that collapses at game zoom, and the accent is already the fox's
  stealth.
- **The blades up** (Flashing Blades worn). Two daggers stood upright on
  the renderer's stance band at Warrior J's two flanks (0.3 rad above
  level), grips on the band, 9 u blades pointing up, A's edge line and
  the gold hairline along each, the guard across. The body's own weapon as
  its guard, at body scale; no plate, no bracket. The stance blocks only
  while she attacks, which is the server's test (`blockWhileAttacking`,
  `tick.ts:748`) and on no field, so the mark stands the same attacking
  or idle and never dims. **The flare** is J's guard flare, A's spark and
  splinters at the place nearest the attacker, on an `OnBodyFrame.guardBeat`
  of kind `"blocked"`. **The counter** is the `bearer-blocks` trigger's
  own message, caster the Assassin, one hit on the attacker: A's thrust
  from her main hand to it, with its shadow and the renderer's star, when
  the hand is within the blade's reach (the blade and its blur, 24 u);
  the star alone when it is not.
- **The elite hairline.** Fox's Promise and Flashing Blades are the
  board's elites and the gold goes on their marks: the pledge's thread,
  the blades' line. No dual is elite, so no dual's blade carries it. Never
  the only read.

**Which step is the read.** At game zoom the per-skill read is at body
scale: one blade from the high side with a notch is a lead, one from the
low side with the latch is an answer, two blades converging with two dark
streaks under them is a dual. The second star is 5 px and the second read.
Nothing per skill is smaller than that: three of the six duals share one
look and the bar names them (row 5).

**The shadow holds A's four lines** and is used in one new place, the
pledge, which is still the blade's own shadow in the place A put it,
under the blade. Not Dark's smoke, not Arcane's echo, not red (row 9).

**No stamp.** As A: no stamp and no fan on any dagger, and no weight on
the two falls beyond A's slam, which is the ground's and not the weapon's.

## Beside board A

What B takes from A unchanged: the dagger at rest and its hands; the
thrust with its blur and its shadow, the gold hairline option on it
(unused here); the landing and the three band rules (the turn about the
foe the shorter way round ≤ 2.2 rad, the blade's turn about the landing,
the cut at the band), measured again below for two blades; the opening
and the answer, drawn only to show B apart and in the stack; the
reference dual, which `dualLand` draws through A's `thrust` twice with
A's shared landing; the spokes and the splash star; A's parry, slam and
crit as borrowed there. The `kitOn` floors, the dashed `bands`, the
notes, the figure and the scene are A's board helpers copied, with an
enchantment ring added to the figure for Fox's Promise.

What B adds: the second star, the splash's second star, the pledge and
its break, the blades up, the flare (J's, re-exported) and the counter
with its reach. Nothing in A's kit was changed; A's board re-renders
byte-identical.

- **Warrior B** (`5273-steel-stances-study.md`): the stance's worn marks
  sit on the band at the three places; the blades up stand off the band
  at two of them and are the weapon, not plates or teeth. B's spend
  timing (250 ms) is the pledge's break timing; the break itself is cut
  shadow, not a thrown mark.
- **Warrior F** (`5273-steel-hammers-study.md`): the smash is the hammer's
  weight; Horns and Trampling Ox take A's slam alone (row 2).
- **Warrior I** (`5273-steel-slashes-study.md`): the twin pass is two
  strokes of one sword crossing on the body and is not the dual (row 9).
- **Warrior J** (`5273-steel-blocks-study.md`): the model for Flashing
  Blades: a block stance flaring on `guardBeat` and the trigger's own
  message drawn on the attacker. J's flare is borrowed unchanged; J's
  ripostes are a sword's and the counter is a dagger's thrust (row 9).
- **Warrior M** (`5273-steel-brawl-study.md`): a hit with `damage` 0 is
  not `struck` unless it knocked (`steel-blows.ts:199-201`); Exhausting
  Assault's interrupt on a hit whose damage fell to nothing is handled in
  row 4.
- **Ranger A** (`5273-steel-arrows-study.md`): the archer in row 8 is
  Ranger A's bow; the counter at range is the star alone.
- **Holy guard** (`5273-holy-guard-study.md`): the flare keys on the
  beat's kind exactly as `holy-guard.ts:215-221` does; Flashing Blades
  takes J's Steel flare, not Holy's light.

## The eight

Values at rank 12 (`atTwelve`). "Fields" are what the look keys on; a
field the frame lacks is in § For the renderer, named and cut. All six
duals are 5 Energy, `strikes: 2`, `weapon: "daggers"`, single-enemy
melee; five follow an off-hand and Exhausting Assault follows a lead.

| Skill (catalog)                       | Role, time                       | Fields                                                                                    | Look                                                                                        |
| ------------------------------------- | -------------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Death Blossom (`:204-264`)            | dual; 0 s, 6 s                   | targeted hit `damage` 1 or 2; each adjacent foe a hit, not `targeted`, `damage` 1 or 2    | the dual, the stars by count; A's spokes to each listed hit, a star or two where each lands |
| Horns of the Ox (`:326-375`)          | dual; 0 s, 12 s                  | targeted hit `damage` 1 or 2; `knocked` iff the foe stood alone                           | the dual; A's slam under the renderer's lying pose on `knocked`                             |
| Trampling Ox (`:778-827`)             | dual; 0 s, 8 s                   | targeted hit `damage` 1 or 2; `knocked` iff the foe was Crippled                          | the dual; A's slam on `knocked`; the dust is the renderer's                                 |
| Exhausting Assault (`:1784-1832`)     | dual, follows a lead; 1/2 s, 8 s | targeted hit `damage` 1 or 2; `interrupted` when the foe was acting                       | the dual; A's parry on `interrupted`; the Overcast has no event (cut)                       |
| Nine Tail Strike (`:2310-2352`)       | dual; 0 s, 8 s                   | targeted hit `damage` 1 or 2; `critical`                                                  | the dual; unblockable has no tell (cut)                                                     |
| Blades of Steel (`:4182-4234`)        | dual; 0 s, 8 s                   | targeted hit `damage` 1 or 2; `critical`                                                  | the dual; the recharging count is a client game test (cut)                                  |
| Fox's Promise (`:3900-3933`, elite)   | enchantment; 10e, 1 s, 20 s      | `onBody`: `startedAt`, `endsAt`, `facing`; its end: `spentBy` or `endedBySwing`           | the pledge; the break on her own miss; the plain fade on a run-out                          |
| Flashing Blades (`:4079-4113`, elite) | stance; 10e, 0 s, 30 s           | `onBody`: `guardBeat` of kind `"blocked"`; the trigger's message, one hit on the attacker | the blades up; J's flare; A's thrust as the counter within reach, the star alone beyond     |

Rows 1 to 6 are the duals and rows 7 and 8 the elites, each with the
land, the payoff, the case left and a game-zoom or close-up panel. Stack
scenes folded into skill rows: one of two (rows 0, 2, 10), the critical
dual (row 5), the alternatives drawn and rejected (row 6), the archer at
range (row 8), the dual beside the bar (row 10).

## Decisions on the open points

1. **What a dual's land shows: as recommended, A's reference as drawn.**
   Both blades meeting at one landing, the renderer's star, no notch and
   no latch. The alternative, a third land mark that claims the proof as
   A's answer does (the latched notch cut through), was drawn (row 6,
   panel 3) and is too little and too much at once: the cut is 2 to 3 px
   at game zoom, and the dual's hit proves only that a mark was there,
   which two blades already say. Exhausting Assault, which follows a
   lead, takes the same land (row 4): the land says "the third step",
   not "which mark".
2. **One strike or two: as recommended, with the second star.** The
   thrust is the skill's, so both blades always; `damage` 2 adds the
   second gold star 5 u past the renderer's along the landing's normal,
   `damage` 1 shows one, and `blocked` leaves the renderer's float to say
   the rest. The alternative of one blade on `damage` 1 would guess a
   hand the frame does not name. A lit meet spark in place of the second
   star was also drawn (row 6, panel 4) and rejected: it lands where E's
   crit flash goes and the two would fight on a critical dual, and a
   white spark on steel is Holy's and Arcane's grammar.
3. **Death Blossom's splash: as recommended, A's spokes.** The frame's
   facts are Jungle's (extra untargeted hits, a count on the target), so
   the mark is the same shadow thrown; the dual over it, two blades
   against Jungle's one with the latch, is what reads them apart (row 1,
   panel 3). A neighbour whose own `damage` counts 2 gets a second small
   star. No "blossom" of its own.
4. **The falls: as recommended, A's slam** at the foe on `knocked`, under
   the renderer's lying pose, for Horns and Trampling Ox alike; not F's
   smash, which is a hammer's weight (row 2, panel 4).
5. **Exhausting Assault: as recommended.** A's parry at the foe's hand on
   `interrupted`, as Disrupting Stab; no cast art for its 1/2 s; the
   Overcast cut. With one addition: when the interrupt landed but the
   damage fell to nothing, `interrupted` is on the hit and the dual's
   thrust is drawn, since the hit landed; the stars follow `damage`.
6. **Cuts: as recommended.** Nine Tail Strike's unblockable, Blades of
   Steel's bonus and its recharging count, Fox's Promise's unblockable,
   Exhausting Assault's Overcast, Horns' "alone" and Trampling's
   "Crippled" as such: each with no tell. `knocked` and `interrupted`
   carry what they carry.
7. **Fox's Promise: as recommended, drawn.** The pledge in the shadow
   accent at body scale, the end beat on her own miss through `spentBy`
   or `endedBySwing`, the plain fade on a run-out, no fox. The accent's
   two risks are held (row 9, panel 4).
8. **Flashing Blades: as recommended, with the reach stated.** A worn
   look that stands on the stance band whatever she does, J's flare on a
   `"blocked"` beat, A's thrust from her hand to the attacker on the
   trigger message with `casterBounds`, and for an attacker whose landing
   is past 24 u from her hand, the star alone. The reach is geometry from
   `casterFeet` and the hit's `at`, not a range or a snapshot read.
9. **The plan: confirmed, 8.** Nothing moves into or out of B. D's three
   duals and F's Vampiric Assault take the dual whole, with the stars by
   count; C's Moebius Strike takes the dual as what it follows.

## Reads apart

- **A lead, an answer, a dual** (row 0, panel 4): one blade from the high
  side with a notch; one from the low side with the latch; two blades
  converging with two dark streaks and two stars.
- **The dual, the plain double strike** (row 0, panel 3; row 9): two
  blades in; the pose's second stab with nothing of ours.
- **The dual, I's twin pass** (row 9): two short blades converging from
  two hands; two long strokes of one sword crossing on the body.
- **Death Blossom's spokes, Jungle's spokes, E's fan** (row 1, panel 3):
  the same flat dark spokes off a dual and off an answer; E's lit steel
  sweeping low is not drawn here, A showed it.
- **Horns' fall, F's smash, the plain knockdown** (row 2, panel 4): two
  blades over A's slam; the hammer over the same slam; the lying pose
  alone.
- **Trampling Ox on a Crippled foe, Horns on a lone foe** (row 3, panel
  4): one fall; the dust is the renderer's and the only difference.
- **Exhausting Assault, Disrupting Stab, M's feint** (row 4, panel 4): two
  blades with the parry; one blade with the notch and the parry; the
  parry alone.
- **Nine Tail Strike, Blades of Steel, Death Blossom on a lone foe** (row
  5, panel 4): one look, by design.
- **Fox's Promise, B's plate, a Dark enchantment** (row 7, panel 4): two
  dark slivers on the floor under a brass ring; four iron plates on a
  stance band; violet smoke.
- **Flashing Blades, J's guard, J's bracket** (row 9, panel 2): two
  upright daggers at the flanks; a fitted plate on the band; a bar under
  the feet.
- **Flashing Blades' counter, J's Riposte, Gladiator's counter** (row 9,
  panel 3): a dagger's short thrust under the flare; a sword's long slash
  with its bite; a sword's level thrust with the hairline.
- **The pledge, Dark's smoke, Arcane's echo** (row 9, panel 4): a
  hard-edged charcoal silhouette with a steel rim; violet smoke with a lit
  rim; a lilac pane with a prism edge.

## The stack

Rows 10 and 11, and the scenes folded into skill rows:

- **The whole chain on one foe** (row 10, panel 1): a lead (Jagged
  Strike), an answer (Fox Fangs), a dual (Death Blossom). Three messages,
  three complete looks, nothing joining them. The earlier looks at the
  time of the dual are their own fades.
- **A dual on a foe that bears only a lead mark, beside Exhausting
  Assault on it** (row 10, panel 2): `chainAllows` fails before the
  strikes, the first strike pushes `attack-missed` with
  `reason: "out-of-sequence"`, no hit, nothing of ours; Exhausting
  Assault follows a lead and lands with the parry.
- **One landed, one blocked; both landed; both blocked** (row 10, panel
  3): `damage` 1 with `blocked`, one star; `damage` 2, two; no hit and
  nothing of ours, the floats.
- **Death Blossom on a foe with two neighbours, every r+8 dashed, beside
  a lone foe** (row 1): the spokes against the dual alone.
- **Horns on a lone foe beside the same with an ally adjacent** (row 2);
  **Trampling Ox on a Crippled and a sound foe** (row 3).
- **Exhausting Assault on a caster, an attacker and an idle foe** (row 4).
- **Fox's Promise worn, broken by a blind miss, running out** (row 7).
- **Flashing Blades worn while attacking, a swordsman blocked, an archer
  blocked at range, idle and struck** (row 8).
- **A critical dual** (row 5, panel 2).
- **The dual beside the foe's bar** (row 10, panel 4); **a foe due north,
  the Assassin north, neighbours all round** (row 11); **two Assassins on
  one foe** (row 11, panel 4).

## Floors

Row 12: the dual, the pledge and the blades up on the four shipped
floors. Two shadows converging are twice the charcoal. On heavenly ground
the blades read by their iron edge and the shadows by their own dark; the
rims are lost and not needed. On wet sand everything reads. On the
Training Ground's grass the charcoal is a little darker than the floor
and the steel rim carries each outline, as the dark-decal rule asks, for
the pledge's two slivers as for the thrust's. On the hall the charcoal is
within a step of the floor and the 0.45 u rim is the shadow, twice; the
blades up stand lit against it.

**The bar band.** Nothing of ours lies over any body's r+8 line within
its column, measured as #5652's `overBand` (`steel-vocab.ts:252-254`):
the line at r+8, the column r+8 either side, open upward, for the
Assassin, the foe and every neighbour (`others`). A's three rules carry
it unchanged, the landing shared by both blades:

1. the landing turns about the foe's centre in 0.1 rad steps, the
   shorter way round of the two, at most 2.2 rad either way (the
   renderer's `CLEAR_TURN`), until it lies over no line; when neither way
   clears, nothing of ours is drawn;
2. each blade turns about the landing toward the landing's inward normal
   in 0.1 rad steps until blade and blur are clear;
3. what would still enter a band is cut: each blade, each blur and each
   shadow stop at the band's edge; the second star is left out there.

The script measures the dual over 360 facings of the pair at 39 u:

| Facings at 39 u            | Share           |
| -------------------------- | --------------- |
| landing turned             | MEASURE_TURNED  |
| a blade swung              | MEASURE_SWUNG   |
| a blade cut by a band      | MEASURE_CUT     |
| one blade gone             | MEASURE_ONEGONE |
| both gone, the stars alone | MEASURE_BOTH    |
| nothing of ours            | MEASURE_NOTHING |

The "nothing" share is A's: the foe within MEASURE_FIRST of due north
stands wholly over the Assassin's line inside her column and no turn of
the shared landing clears it (row 11, panel 1, left). The dual is then
the renderer's alone: the swing flash, the orange arc, the floats and the
gold star carry both strikes. Past that the landing turns the shorter way
to the far flank and both blades swing about it, hilts outside the foe
(right). Two blades from two hands swing and are cut more often than one,
which is the price of the shared landing and is paid by the blades, never
by moving the landing twice: an answer and a dual on the same facing land
at the same point.

## Reduced motion

Row 13: one frame held 300 ms, no travel of ours, no shake. The dual is
a still at full length, both blades at once, their blur as still strokes,
both shadows, the stars; the spokes and the slam are stills already; the
pledge's break is one frame at half for the end's 250 ms; the flare and
the counter are one frame at full. The worn pledge and the blades up never
move. The renderer's floats keep their own rule.

## For the renderer

Hooks per skill id, from what `signatureStrikeOf`
(`combat-feedback.ts:321`) and the `onBody` frame already build. No wire
field, no game-core change. Every art that draws at the hand sets
`casterBounds` (`skill-signatures.ts:443`, #5403); Death Blossom sets
`hitBounds` for the spokes (`:464`, #5486).

- **The strike loop, confirmed.** `chainAllows` and `requires` are tested
  once per victim before the strikes (`weapon-attack.ts:1685-1699`); the
  loop runs `strikes` times (`:1701`); an out-of-sequence victim fails
  with the first strike only (`:1694`, `:1707`), pushing `attack-missed`
  with `reason: "out-of-sequence"`, carried as `attack-out-of-sequence`
  on the wire; a victim killed by the first strike is skipped by the
  second (`:1709`); a miss is `attack-missed` (`:1717-1721`), a block
  `attack-blocked` (`:1723-1744`); each landed strike pushes its damage
  through `landBlow` (`:1747-1759`), runs `markChain` (`:1780`) and the
  skill's effects through `land`, once per strike on the bodies that
  strike hit (`:1790-1793`). A dual's landed hit therefore sets the foe's
  mark to `dual` (`chain.ts:34-39`), which C's Moebius Strike follows.
- **What `signatureStrikeOf` builds, confirmed.** Per body, `damage`
  counts the `damage` (and `life-stolen`, `:371-374`) events, `critical`
  ORs the damage events' flag (`:376`), `knocked` comes from
  `knocked-down` (`:413-414`), `interrupted` from `interrupted` or
  `attack-interrupted` (`:415-417`), `blocked` only on a body already hit
  (`:488-494`, #5499). Neither `ImpactHit` (`skill-signatures.ts:295-362`)
  nor `ImpactFrame` (`:365-428`) carries a per-strike order or index. So a
  dual's targeted hit shows `damage` 1 with `blocked`, or `damage` 1 with
  nothing else (the other strike missed), or `damage` 2; both blocked or
  both missed is no hit and nothing of ours.
- **The pose, confirmed.** The figure's second stab is `struckTwice`,
  called only on the wire's `doubleStrike` flag (`combat-feedback.ts:694-695`),
  which the protocol allows on `cause: "weapon"` messages alone
  (`p2p.ts:3339-3340`); hits are counted when the swing timer falls back
  (`attack-clock.ts:281`). A dual is a skill message and gets one stab.
  Our two blades do not fight it.
- **Whose body, what radius**, as A: `ImpactHit` carries `at`, `tall` and
  `facing`, no radius and no id. Every hit of the six duals is a foe at
  `ACTOR_RADIUS`; the Assassin's own body is never a hit here. The hand is
  `ImpactFrame.caster`, one point; the off-hand side is geometry from
  `casterFeet` toward the hit, as A's `handOf`. Flashing Blades' counter
  has the Assassin as caster and the attacker as its one hit.
- **The role**: `getSkill(skillId).attack.chain.role === "dual"`, a
  per-skill constant: both thrusts and the shared landing.
- **The band**: the landing, each blade's turn and the cut as § Floors,
  against every body on the frame (`hits` and `casterFeet`); the second
  star tested too.
- **`assassin.death-blossom`**: `impact`: for the targeted hit (`damage`
  > 0), both thrusts from `caster` and the shared landing, 400 ms from
  > `ImpactFrame.age` then the fade; the second star when its `damage`
  > counts 2; the spokes from the targeted hit's `at` to every other hit's
  > `at`, a small star at each and a second where that hit's `damage`
  > counts 2; `hitBounds` round every hit; the spokes are ground art. On
  > `critical`, E's crit flash at the landing.
- **`assassin.horns-of-the-ox`**, **`assassin.trampling-ox`**: as above
  without the spokes; on `knocked`, A's slam at the hit's `at`, under the
  renderer's lying pose. A hit with `damage` 0 that is `knocked` is still
  `struck` (`steel-blows.ts:199-201`) and draws the thrusts with no star.
  The Crippled dust is the renderer's.
- **`assassin.exhausting-assault`**: as above; on `interrupted`, A's parry
  at the foe's hand. The thrusts are drawn on `interrupted` even when
  `damage` is 0. No `cast` hook; no Overcast tell.
- **`assassin.nine-tail-strike`**, **`assassin.blades-of-steel`**: the
  dual, the stars by count, E's crit on `critical`. Nothing else.
- **`assassin.foxs-promise`**: `onBody`: the pledge at the two rest hands
  derived from `at` and `facing`, under the body, over the renderer's
  enchantment ring, for the status's life; `end`: when `spentBy` is her
  attack skill or `endedBySwing` is set, the break over 250 ms; otherwise
  the plain fade. The cast is the renderer's `castGlow` (an enchantment,
  `cast-beats.ts:65-66`).
- **`assassin.flashing-blades`**: `onBody`: the blades up at J's two
  flanks for the status's life, never dimmed; on `guardBeat.kind ===
"blocked"`, J's flare at the place nearest the beat's attacker, 250 ms
  as `holy-guard.ts:215-221` times its own. And `impact` under the same
  id for the trigger's message (`cause: "skill"`, caster the Assassin,
  `statuses/assassin.ts:503-515`): for its one hit, A's thrust from
  `caster` to the landing with its shadow when `caster` is within 24 u of
  the landing, else nothing of ours beyond the renderer's star;
  `casterBounds` set when the thrust is drawn.
- **Timing**: thrusts and land 400 ms, then the fade to 0.7 s; the blur
  fades over the 400 ms; the spokes and the slam with the land; the break
  and the flare 250 ms.
- **Nothing reaches r+8**: both tips at r-3 in and 3 u up; the stars on
  the landing's normal, the second tested; the blur behind each hilt; the
  shadows 2.8 u below the blades; the spokes between feet and rim; the
  pledge at the hips, 2.8 u below the hands; the blades up from r+1.85 to
  r+10.85 at 0.3 rad above level, 11 u under the line at their tips and
  tested against every body. Each is turned, cut or left out by the band
  rules before it is painted.

### Gaps, named

Each needs data the client lacks. None is added; each is cut or is a
developer's card.

- **Which of the two strikes landed, crit or was blocked**: the frame has
  counts, not an order. Both blades, the stars by count. A per-strike
  index on `ImpactHit` is not asked for.
- **Which off-hand opened the dual, when and where**: only by pairing
  messages in time. Never.
- **Whether the foe still bears the dual mark** for C's Moebius Strike:
  on the server only (`Combatant.chainMarks`). The developer's card, if
  ever wanted; C's problem, not drawn here.
- **Unblockable** (Nine Tail Strike, Fox's Promise): no field. Cut.
- **"Alone", "Crippled", "casting a spell", "attacking"**: the server's
  tests (`effects.ts:3413-3424`; `if target-has-status crippled`;
  `if interrupted-spell`; `blockWhileAttacking` at `tick.ts:748`), read
  only through `knocked`, `interrupted` and the `"blocked"` beat. Never
  from the snapshot or the pose.
- **The Overcast**: no event (`effects.ts:2934-2938`). Cut.
- **Blades of Steel's recharging count**: the caster's skill bar, a client
  game test. Cut.
- **Which status rolled a block**: not on `attack-blocked` (J's gap). The
  look keys on the beat's kind and needs no `blockedBy`.
- **A broken chain and Fox's Promise**: an out-of-sequence failure pushes
  no `bearerMissed` (`weapon-attack.ts:1694`), so the pledge stands. Noted,
  not changed: whether a broken chain should end the promise is game-core.
- **The guard beat on a broken chain**: still on `origin/main`
  (`guard-beats.ts:37-41` records every `attack-missed` as `"missed"`,
  `reason` unread). It does not touch a look that keys on `"blocked"`.
  A's developer card stands.
- **`SpentEnds` and whose message**: `SpentEnds` takes `status-expired`
  from any skill or weapon message (`guard-beats.ts:164-174`), not only
  the bearer's. For Fox's Promise the only skill or weapon message that
  carries its expiry is her own failed attack (`bearerMissed` runs inside
  it), so `spentBy` and `endedBySwing` mean what the pledge reads. A
  run-out expires on the tick and reaches neither.
- **Death Blossom's neighbours' bands**: the frame carries its hits and
  the caster; every body the spokes reach is a hit, so the band test
  covers them. A neighbour not hit is not on the frame and not drawn to.

### Slice cut

- **B1, the duals** (rows 1 to 6): Death Blossom, Horns of the Ox,
  Trampling Ox, Exhausting Assault, Nine Tail Strike, Blades of Steel.
  One `impact` per skill id in A's `steel-daggers.ts`: the two thrusts
  from the hand with the shared landing and the band rules, the second
  star, the spokes with `hitBounds`, the slam on `knocked`, the parry on
  `interrupted`, E's crit. After A1 and A2 (the thrust, both hands, the
  band rules).
- **B2, the elites** (rows 7 and 8): Fox's Promise, Flashing Blades. Two
  `onBody` looks, the pledge's `end` on `spentBy` or `endedBySwing`, the
  blades' flare on the `"blocked"` beat and the counter `impact` with its
  reach. Needs only A1's shadow and blade and may land before B1.

## The Assassin board plan

Confirmed as A left it; nothing moves into or out of B. On `origin/main`
the catalog holds 28 Dagger Mastery skills; ten attacks in the file are
`chain.role: "dual"` and six of them are Dagger Mastery. The other four
are Twisting Fangs, Critical Strike and Shattering Assault (Critical
Strikes, board D) and Vampiric Assault (Deadly Arts, board F). Six duals
plus Fox's Promise and Flashing Blades is 8; 110 = 13 + 8 + 7 + 8 + 9 + 9

- 11 + 9 + 12 + 12 + 12 still.

What later boards take from B: the dual whole, both thrusts at A's shared
landing with the stars by count, for D's Twisting Fangs, Critical Strike
and Shattering Assault and F's Vampiric Assault; the dual as what Moebius
Strike follows (C); the pledge's shape of an end beat on `spentBy` for
any Assassin enchantment that ends on her own act; the blades up and the
counter's reach for J's stances that block.

## Out of scope

- Boards C to K and their slices. The plan above is confirmed, not
  drawn.
- D's and F's duals: B's dual is what they take, but B does not draw
  them. C's Moebius Strike and the later readers of a dual mark (Impale,
  Signet of Deadly Corruption, Assault Enchantments).
- The renderer's own pieces: the figure, the weapon pose and its
  alternation, the plain double strike, the orange arc, the swing flash,
  the gold star, the crit tint, the knockdown, the category rings, the
  cast glow, the condition cues, the lock layer, the floats and the
  combat log.
- The guard-beat out-of-sequence bug, named by A for a developer's card.
- Any game-core or wire change, including whether a broken chain should
  end Fox's Promise, a per-strike index, a chain mark on the wire, an
  unblockable flag, an Overcast event, an "alone", "Crippled" or
  "attacking" flag, a `blockedBy` on `attack-blocked`.
- Paragon and Dervish. Sound, mechanics and game code.
