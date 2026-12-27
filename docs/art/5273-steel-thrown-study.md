# Steel thrown study: Deadly Arts board F, the thrown daggers and the palms

Part of epic #5273, Assassin slice, board F (#5953). The sixth Assassin
board and the first of Deadly Arts: the three thrown daggers, the three
palms and the three readers of a chain mark, nine skills. It stacks on
board D (`5273-steel-crits-study.md`) and through it on A, B and C: A's
thrust, notch and latch, B's dual and second star, D's open hand are taken
unchanged and nothing of them is redrawn. The board is
`5273-steel-thrown-study.png` (1076 px wide, 1579 KB), built by
`scripts/assets/5273-steel-thrown-study.mjs` with no arguments; the
vocabulary is `scripts/assets/steel-thrown-vocab.mjs`, which stacks on
`steel-crit-vocab.mjs` and takes the Paragon javelin and the Ranger arrow
from `steel-throw-vocab.mjs` only to read apart from them.

Six things the card assumed turned out otherwise on `origin/main`
`deb17072ba` (2026-12-25), and the board follows the code: Entangling Asp is
a melee-range spell (`RANGE_MELEE`, `assassin.ts:2851`), not spell range;
Dancing Daggers' three shots leave in one tick on one line
(`simulation.ts:9035`, the release at `:9047`), so any fan is the art's;
the poison status id is `poison` (`statuses/common.ts:20`), not `poisoned`;
Expunge Enchantments' self-disable reaches no frame field, since
`skill-disabled` goes to the bar's lock layer alone
(`combat-feedback.ts:87`, `:774`); Impale and Entangling Asp without their
mark send no hit at all, the `if` on `target-chain-mark` (`assassin.ts:2218`,
`:2860`) gating every effect, so there is no frame to draw a refusal on;
and `life-stolen` is one more count in the hit's `damage`
(`combat-feedback.ts:395`), so a landed vampiric blow counts 2 where any
other blow counts 1, and nothing else on the wire says a dual was vampiric.

![Board F](5273-steel-thrown-study.png)

## Family language

Row 0. Four shapes, all steel and charcoal, no earth tone anywhere: the
earth damage of six of the nine shows in the renderer's float and nowhere
else.

- **The thrown blade.** A's 9 u dagger, point first in the air, with the
  Assassin's shadow accent as its smear: a charcoal run of up to 14 u behind
  the hilt, rimmed with A's edge, no gold spine. Under it A's squashed
  shadow on the floor, flattened along the flight. It is Steel's third
  flight, beside the Paragon javelin and the Ranger arrow (§ Reads apart).
  Three of them in a fan are Dancing Daggers: each on its own lane, 2.4 u
  apart at mid-flight, 0.16 rad apart at the hand, the lane by the shot's
  `seed` mod 3.
- **The stick.** Where a thrown blade landed it stands out of the foe, a
  third buried, for the hit's 300 ms, then it is gone. Its place says the
  step: at A's chest landing for a hit; at the foot line, r-2 below the
  centre on the caster's side, when the landing crippled; laid level across
  the brow, r-4 up and r-7 in, when it interrupted. The star and the cues
  are the renderer's.
- **The palm.** D's open hand, and the mark under it says the step (D's
  decision 7). Three cases: on A's notch (Iron Palm places a lead), on A's
  latch (Mantis Touch places an off-hand), closed to a grasp with nothing
  under it (Expunge Enchantments, which places no mark). Behind the hand,
  when the palm knocked down, the shove: two charcoal strokes 7 u long from
  her side into the foe, motion, not a mark. No hairline, since none of the
  nine is elite; no far-side charcoal, which is D's critical.
- **The three readers.** The drop: a wound-red bead under the dual's star,
  the steal (Vampiric Assault). The impale: the blade driven straight down
  into the dual's landing, the dual's two shadows redrawn faint under it as
  the mark it reads. The asp: a charcoal coil 1.6 u wide rising out of A's
  notch, climbing the foe's near rim for 1.7 rad, with a steel head. Each is
  the one thing F adds over A's and B's art.

Palette: A's `STEEL` (iron, steel, edge) and `SHADOW` (cast, rim), E's
wound red for the drop. The board draws at 2 px/unit (bodies 28 px);
close-ups at 2.6x, three-ups at 1.6x, game zoom at 1 px/unit.

## Beside boards

- **A, the chain** (`5273-steel-daggers-study.md`): the thrust, the opening
  (the notch and the star) and the answer (the latch). F draws on them and
  redraws none: Dancing Daggers and Iron Palm place A's opening, Mantis
  Touch A's answer, exactly as a dagger's (decision 5). The landing's turn
  when a neighbour's band covers it (`landingTurn`, `steel-daggers.ts:309`)
  is A's and holds for a thrown blade's stick.
- **B, the duals** (`-duals-`): Vampiric Assault takes B's dual whole, both
  thrusts at A's shared landing, the stars by count, on F's own threshold
  since the steal doubles the count; F adds the drop. B's
  § Out of scope hands "the later readers of a dual mark" here: Impale is
  the first drawn reader.
- **C, the off-hands** (`-offhands-`): the latch's two lit lips under Mantis
  Touch's palm are C's drawing of A's answer.
- **D, the crits** (`5273-steel-crits-study.md`): the palm, shipped in D2 as
  `PALM_STRIKE` (`steel-crits.ts:298`): the open hand (`paintPalm`), its
  place beside the landing (`laidPalmOf`, `:199`) and its cast, the hand
  drawn back. D's Palm Strike is an attack with a thrust's blur under the
  hand; F's palms have no blur and no blade (§ Reads apart). The far-side
  charcoal and the hairline are D's and stay unused.
- **E, the crit wards** (`5273-steel-crit-wards-study.md`): her rim is E's;
  nothing of F's goes on her body. Expunge's self-disable, which would be
  the one candidate, is not on the frame.
- **Paragon A and B** (`5273-steel-spears-study.md`, `-throws-`): the
  javelin's flight behind the sprite's head, the smear, and the rule "a
  flight promises no conditional" (throws § 103), which F keeps for
  Crippling Dagger and Disrupting Dagger. The `projectile` hook is theirs;
  F keys it on `skillId`, not `attackSkillId` (§ For the renderer).
- **Ranger A** (`5273-steel-arrows-study.md`): the arrow, the second thrown
  shape the blade reads apart from. The Ranger venoms are not borrowed
  (decision 4): the asp's poison is steel and charcoal, and the Poisoned cue
  says the colour.

## The nine

Rank 12, from `packages/game-core/src/skills/catalog/assassin.ts` on
`origin/main` `deb17072ba`. All `assassin.deadly-arts`, all one foe, none
elite.

| Row | Skill                | Type, numbers                                                                 | What F draws                                                         | Keys                                              |
| --- | -------------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------- |
| 1   | Dancing Daggers      | spell, half range, 5e, 1 s, 5 s; three shots, 29 earth each; places a lead    | three blades in a fan, three sticks at the chest, A's opening        | `skillId`, `seed`, `damage`                       |
| 2   | Disrupting Dagger    | spell, half range, 5e, 0.25 s, 10 s; 30 earth; interrupts                     | one blade; the stick at the chest, or laid across the brow           | `interrupted`                                     |
| 3   | Crippling Dagger     | spell, half range, 5e, 1 s, 5 s; 51 earth; Crippled 12.6 s if moving          | one blade; the stick at the chest, or at the foot line               | `applied` holds `crippled`                        |
| 4   | Iron Palm            | skill, touch, 5e, 0.75 s, 20 s; 41; knockdown 2 s if hexed or conditioned     | D's hand back; the palm on A's notch; the shove behind it            | `knocked`                                         |
| 5   | Mantis Touch         | skill, melee range, no `touch`, 5e, 0.75 s, 10 s; Crippled 17 s               | D's hand back; the palm on A's latch                                 | none of F's (`applied` is the cue's)              |
| 6   | Expunge Enchantments | skill, touch, 10e, 0.75 s, 30 s; strips 1; own skills disabled 4.8 s, +1 each | D's hand back; the grasp, closed over nothing                        | none of F's (`removedEnchantments` is the motes') |
| 7   | Vampiric Assault     | dagger dual after an off-hand, 5e, 0 s, 8 s; two blows, each steals 34        | B's dual whole, its stars on F's count; one drop under the landing   | `damage` (a landed blow counts 2), `blocked`      |
| 8   | Impale               | skill, melee, 5e, 1 s, 15 s; 85 earth, Deep Wound 17 s; needs a dual          | the dual's ghost, the blade driven down into it                      | the hit itself (no mark, no message)              |
| 9   | Entangling Asp       | spell, melee range, 10e, 1 s, 20 s; knockdown 2 s, Poison 17 s; needs a lead  | A's notch again, the coil out of it round the near rim, a steel head | the hit itself; `knocked` is the pose's           |

## Decisions on the open points

1. **The thrown dagger is A's blade, flying.** Not a new shape: the 9 u
   dagger, point first, hilt behind, and its two pieces of shadow. The smear
   is the shadow accent of the family row and is charcoal rimmed with the
   edge, never gold: the gold spine is the javelin's. It grows over the
   first fifth of the flight to 14 u and holds. Under it the floor shadow is
   A's squashed disc stretched along the heading, which is what puts the
   blade in the air rather than on the ground. Dancing Daggers' three are
   one blade drawn three times, not three turning blades: the lanes 2.4 u
   apart, the fan 0.16 rad at the hand, so at game zoom three parallel
   blades read as one cast and not as three casts from three hands. The
   ground draws nothing while they fly: the flight promises nothing, since
   each shot can be dodged alone. The flight is keyed on `skillId` (the
   spell shot path, #5279), and the art replaces the sprite: `ProjectileArt`
   is "a skill's shot in place of its sprite" (`skill-signatures.ts:283`),
   and `paintOver` is for an attack skill's shot only.
2. **The three landings are one stick in three places.** A hit is the blade
   standing out of the chest landing, a third buried, for 300 ms, on its
   lane: Dancing Daggers' three sticks beside each other are the count, and
   a dodged shot is a missing stick. A's opening is drawn by each landing at
   the one place all three land, so it reads once. Disrupting Dagger's
   interrupt: when `interrupted` is true the stick is laid level across the
   brow, point into the foe, where the renderer's cut cast bar and its
   float are; a plain hit gets the chest stick like any thrown blade.
   Crippling Dagger: the flight shows no promise; when `applied` holds
   `crippled` the stick goes to the foot line on the caster's side, a
   hamstring; when it does not, the chest. One shape, three places, so the
   step is read from where the blade stands, at a glance, before the cue.
3. **The palm says a hand, the mark says the step, the shove says the
   fall.** D's open hand, laid where D lays it, over A's notch for Iron
   Palm and over A's latch for Mantis Touch; Expunge Enchantments closes it
   to a grasp (open 0.15) over nothing, the one palm without a mark. Iron
   Palm's knockdown: `knocked` draws the shove, two charcoal strokes from
   her side into the foe behind the hand, and the renderer's lying pose
   does the rest; `knocked` false is the hand on the notch and nothing else.
   Mantis Touch's cripple and Expunge's strip are the renderer's cue and
   motes; F keys on neither. Her own disable is not on the frame and gets
   no art (gap 2). A palm differs from a thrust at touch range by having no
   blade: F never draws a blade for a touch skill. It differs from D's Palm
   Strike by having no blur: Palm Strike is an attack and its hand lands
   over a thrust's blur; F's palms are skills and land over a mark alone.
4. **The chain readers add one thing each.** Vampiric Assault is B's dual,
   whole, and the drop is F's: one bead of wound red, 2 px at game zoom,
   under the landing whether one blow or two stole, which with the gold and
   steel of the landing is enough to say "drank" without a number; the
   stars stay the count. The steal is one more count in `damage`
   (`combat-feedback.ts:395`), so the drop keys on the skill, not on a steal
   field, F2 counts the stars on its own threshold (§ For the renderer),
   and her gain is the renderer's green float. Impale reads a dual: the
   dual's two shadows come back faint at the landing (B's ghost), and the
   blade is driven straight down into it, point down, standing its length
   out of the foe for the strike's 300 ms; the ghost holds under the blade,
   since Impale reads the mark and leaves it (`assassin.ts:2214`), and goes
   with the blade at the end; the star, the float and the Deep Wound cue
   are the renderer's. Entangling Asp reads a lead: A's notch comes back
   and the asp rises out of it, a charcoal coil climbing the foe's near rim
   for 1.7 rad over the first 150 ms with a steel head, then held for the
   rest of the 300 ms. The poison stays steel and charcoal: the Ranger
   venoms' green is not borrowed, since the Poisoned cue already says the
   colour, and a
   second green in Steel would cost more than it says.
5. **A mark read from range is A's mark exactly.** Dancing Daggers places
   the lead from half range and the notch is A's, at the chest landing, no
   "thrown" variant: a later Iron Palm, Impale or Asp must find the same
   shape whoever placed it, and the renderer's chain is one mark per role.
   Entangling Asp reads it at melee range in the code (gap 1) and the coil
   rises out of the unchanged notch. Decided here, not left to the slice.
6. **The "nothing" cases draw nothing, and could not draw anything.**
   Impale and Entangling Asp without their mark send no hit (the catalog's
   `if` gates every effect), and a dodged thrown dagger sends no hit either.
   F draws no refusal: the missing stick and the foe left clean are the art
   of a miss, and the cast bar that ran is the renderer's.
7. **Mantis Touch follows the code, not the wiki.** The catalog models GW1's
   touch skill as a plain melee-range skill with no `touch` flag
   (`assassin.ts:1478`): its range is the same 40 u, only the Expertise
   discount and the "can't touch" failure differ, and neither is drawn. The
   board names the gap and does not fix it.

## Reads apart

Row 10. Three flights at 1.6x: the thrown blade is 9 u with a charcoal
smear and a floor shadow; the javelin is a 30 u shaft behind the sprite's
head with a 30 u gold-spined smear; the arrow is shorter and darker, with a
trail and fletching. Length, trail colour and the shadow on the floor tell
them apart at any zoom, and the thrown blade is the only one with a dark
trail.

The stick beside A's thrust and opening: the thrust runs hand to landing
with its blur and no blade stands at the end; the stick is a blade with no
hand, standing out of the foe. The opening is the notch and the star, no
blade. The stick and the opening are read together, never the thrust.

F's palm beside D's Palm Strike and a thrust at touch range: D's hand lands
over a thrust's blur, F's over a notch or a latch with no blur; a thrust at
touch range is a thrust, and F draws no blade for a touch skill.

The nine at game zoom, bars on: the fan, the brow stick, the foot stick, the
three hands, the dual with the drop, the upright blade and the coil. Each
is apart from the others by place or shape, and all are steel and charcoal.

## The stack

Row 11. One chain at game zoom in four stills: Dancing Daggers lands and
places the lead (three sticks, the notch); Iron Palm reads nothing but
places a lead again (the hand on the notch); Vampiric Assault, after an
off-hand, is B's dual with the drop; Impale reads the dual (the ghost, the
blade down). Each still adds one F thing to A's and B's.

Eight facings of the flight: the blade turns with the throw, the floor
shadow stays under the blade; the smear is cut where it would enter her own
bar band or the foe's. No facing hides the blade behind a body: it flies
hand to chest, in front of both.

The bar line (#5883): an ally 39 u south of the foe, its bars over the foe's
lower rim. The chest stick turns with A's landing in 0.1 rad steps, clear of
the band; the brow and foot sticks are places, not turned, and are covered
while a column is over them. Measured in the script over 360 bearings of
one neighbour at 39 u:

| Place              | Bearings of 360 |
| ------------------ | --------------- |
| chest, turned      | 38              |
| chest, no clear    | 41              |
| brow, covered      | 78              |
| foot line, covered | 57              |

The foot line is low on the body and the brow high, so a standing column
covers each more often than it covers the chest; both are 300 ms places and
are let be.

A foe under three daggers from two Assassins: one cast's fan still in the
air from the left, another's three sticks landed from below, a third blade
from the right. Six blades, one notch, since the lead is one mark however
many place it. Nothing accumulates past the sticks' 300 ms.

## Floors

Row 12 shows a fan in the air, a stick and the notch, a palm on the latch
and the asp on heavenly ground, wet sand, Training Ground grass and the
hall. On heavenly ground the charcoal smear and the floor shadow are the
darkest things on the cream and carry the flight; the blade holds by its
iron. Wet sand is the risk floor for charcoal, as on every Assassin board:
the smear is 1.6 u wide for this, so it still reads at 2 px, and the
blade's edge line carries the blade where the smear goes grey. On the grass
everything reads, and the floor shadow under the flight is the one piece
near the grass's dark. In the hall the smear and the shadow vanish into the
stone and the blade's steel and edge carry the flight alone, which is why
the blade is A's full 9 u and not a shorter dart. The asp holds on all four
by its edge rim and its steel head; the notch's lit lips are what the asp
rises from. The dark-floor rule holds: the shadow is never alone.

## Reduced motion

Row 13. The flight: the blades and their floor shadows at their positions
each frame, no smear. The fan holds, since it is a place, not motion. The
stick is still for 300 ms with no last breath of smear, then gone; its
three places are places and stay, so the step is still read. The asp is
laid whole at the hit, 300 ms still, instead of drawn out over 150 ms. The
impale's ghost and blade are stills already and stay. The palm without the
shove: the hand on the notch, the
foe down in the renderer's pose; the shove is motion and is left out, the
lying body says the knockdown. The drop is a still already and stays.

## For the renderer

Checked against `origin/main` `deb17072ba` on 2026-12-25. D2 (#5931) is
merged; `PALM_STRIKE`, its `paintPalm` (`steel-crits.ts:151`) and
`PALM_CAST` (`:180`) are there unexported, `laidPalmOf` (`:199`) exported;
F2 exports the two it takes. None of the nine has a
signature today.

- **The thrown blade, one `ProjectileArt` on three ids** (`projectile` on
  the `SkillSignature` of `assassin.dancing-daggers`,
  `assassin.disrupting-dagger`, `assassin.crippling-dagger`). Resolved by
  `skillId`: a spell shot is one with a `projectile` signature
  (`isSpellShot`, `projectiles.ts:86`), carried as `skillId` on the shot
  (`:102`); `attackSkillId` (`:104`) is the attack path and stays
  `undefined`. The art replaces the sprite (`skill-signatures.ts:283`); no
  `paintOver`. `paintGround`: the floor shadow at `at`, flattened along
  `heading`. `paintAir`: the blade at `at` on `heading`, the smear behind
  the hilt growing to 14 u over the first fifth of `t`. Lane: `seed` mod 3
  minus one, times 2.4 u across `heading` at mid-flight, scaled by the fan
  from `from`; one shot (the other two ids) flies the centre lane.
  `bounds`: the smear's box. `reducedMotion`: no smear. `flightSeconds`
  and `clock` are not read. `simulation.ts:9035` reads `shots` and `:9047`
  releases each as its own `Projectile`, so three `ProjectileFrame`s with
  three seeds arrive for one cast.
- **The three landings, one `ImpactArt` each.** `ImpactFrame.hits`, one hit
  (`skill-signatures.ts:368`): `at`, `facing` and the caster through
  `landingOf` (`steel-daggers.ts:365`) for the chest landing and its turn.
  Dancing Daggers: the stick on the shot's lane at the chest landing and
  `paintOpening` (`steel-daggers.ts:608`) as A's; three messages under the
  skill's id, three impacts, the opening three times at one place. The
  stick's lane is `ImpactFrame.seed` (`skill-signatures.ts:433`) mod 3:
  the renderer joins no shot to its impact, but the seed is one higher for
  each signature strike added (`arena-scene.ts:2410`), so three landings in
  a row take three lanes. The flight's lane and the landing's need not
  agree, and a strike or a disease walk (`:2470`) queued between two of the
  three can double a lane; accepted, three sticks read as a count either
  way. Disrupting Dagger:
  `interrupted` (`:351`) true draws the brow stick, r-4 up and r-7 in from
  the caster's side; false, the chest stick. Crippling Dagger: `applied`
  (`:330`) holding `crippled` draws the foot stick, r-2 down on the
  caster's side; else the chest. `damage` (`:305`) is the float's; a hit
  with no damage draws nothing. `takes`: absent, the arts draw on any
  message with a hit and nothing on an empty one (a dodged shot).
  `critical` is impossible on a spell and is not read.
- **The palms, one `ImpactArt` each, plus D's cast.** `cast`: D's hand
  drawn back (D2's `PALM_CAST`), 0.75 s, on all three ids. Iron Palm:
  `paintOpening` as A's, `paintPalm` over it at `laidPalmOf`'s place; when
  `knocked` (`:344`) is true the shove, two charcoal strokes 7 u from her
  side into the foe, 300 ms. Mantis Touch: `paintLatch`
  (`steel-daggers.ts:682`) as A's answer, `paintPalm` over it; `applied`
  holding `crippled` is the renderer's cue and is not read. Expunge
  Enchantments: `paintPalm` at open 0.15 over nothing; `removedEnchantments`
  (`:320`) is the strip motes' (#5436) and is not read; `casterLost`
  (`:390`) and `casterRemoved` (`:394`) are about her own statuses and
  never fire here; the disable is not on the frame (gap 2). No `onBody` on
  any of the three.
- **Vampiric Assault: B's dual with the drop.** `dual("assassin.vampiric-assault")`
  as `steel-daggers.ts:1442` registers the other duals, wrapped twice. The
  second star: `hit.damage` counts damage events and a steal is one
  (`combat-feedback.ts:395`), one `ImpactHit` per body, so one landed
  vampiric blow is 2 and both are 4, and B's `>= 2` (`:1239`) would light
  the second star for one blow. F2 lights it at 3 or more, its own
  threshold for this id, pinned as a test in the slice. The drop: one bead
  under the landing on any hit with `damage` above 0, whatever the count;
  the stars are the count. `blocked` (`:357`): B's first frame, no drop.
  Nothing keys on the steal by name. The floats are the renderer's: each
  landed blow floats its own damage and the 34, her gain in green.
- **Impale: an `ImpactArt` on `assassin.impale`.** On the hit, `paintShadow`
  (`steel-daggers.ts:548`) twice at B's two thrusts' places, faint, held
  for the strike (the mark stays, `assassin.ts:2214`); the blade point down
  at `landingOf`, standing its length,
  300 ms. `applied` holding `deep-wound` is the cue's; `damage` the float's.
  No mark, no message (`assassin.ts:2218`): nothing to draw, nothing
  declined.
- **Entangling Asp: an `ImpactArt` on `assassin.entangling-asp`.** On the
  hit, `paintOpening` as A's, the coil out of the notch's lips round the
  foe's near rim, 1.7 rad over 150 ms then held, the steel head at its end;
  `knocked` is the renderer's lying pose and `applied` holding `poison` the
  renderer's cue, neither read. No lead, no message (`assassin.ts:2860`).
- **Nothing on her body.** No `onBody` art on any of the nine; no `firedAt`,
  no `guardBeat`. `facing` and `moving` are not read by any F art.

### Gaps, named

1. **Entangling Asp's range** is melee in the catalog (`RANGE_MELEE`,
   `assassin.ts:2851`) where GW1 casts it at spell range; the asp is drawn
   at melee. A range change is a game-core card; F does not ask for it.
2. **Expunge Enchantments' self-disable** reaches no frame field:
   `skill-disabled` feeds the bar's lock layer (`combat-feedback.ts:87`,
   `:774`). Accepted; the bar is where a disable is read. A `casterDisabled`
   on `ImpactFrame` would be a renderer card; F does not want it.
3. **The steal is one more count in `damage`**: a landed vampiric blow is
   2 events where a Critical Strike's is 1, so the two are not the same hit
   on the wire, and B's second-star threshold reads one vampiric blow as
   both. F2 carries its own threshold (3 or more) and a test for it; the
   drop keys on the skill id. Accepted.
4. **Mantis Touch has no `touch` flag** (`assassin.ts:1478`): a melee-range
   skill in the code. A `touch` flag is a game-core card; F names it and
   does not spec it.
5. **The shot and its landing are not joined**: `ImpactFrame` names no
   shot, and an `ImpactArt` cannot see arrival order. It has `seed`
   (`skill-signatures.ts:433`), one higher per signature strike added
   (`arena-scene.ts:2410`), so F1 takes the stick's lane from `seed` mod 3
   and three landings in a row get three lanes. A strike queued between
   them can double a lane. Accepted.
6. **Three shots in one tick on one line** (`simulation.ts:9047`): the fan is
   the art's. If the simulation ever spreads them, the lanes stay and the
   fan widens by itself.
7. **`paintPalm` and `PALM_CAST` are not exported** from `steel-crits.ts`
   today (`:151`, `:180`); `laidPalmOf` is (`:199`). F2 exports the two. A
   render change inside the slice, not a card.

### Slice cut

Lane `area:render-4`, after E3 (#5952), two slices:

- **F1, the three thrown and their landings (3)**, rows 1 to 3 and the
  flight parts of rows 10 to 13: the thrown blade's `ProjectileArt` with
  the lane by `seed`, the floor shadow and the smear, on the three spell
  ids; the stick in its three places keyed on `interrupted` and `applied`,
  its lane by `ImpactFrame.seed`;
  Dancing Daggers' opening through `paintOpening`. No `onBody`.
- **F2, the palms and the chain readers (6)**, rows 4 to 9: D's cast on the
  three palms, the palm over A's notch and latch and the grasp over
  nothing, the shove on `knocked`; B's dual on F's own second-star
  threshold, with a test, and the one drop; Impale's ghost and blade down;
  the asp out of the notch. Exports `paintPalm` and `PALM_CAST` from
  `steel-crits.ts`.

## Out of scope

Any `.ts` under `apps/web/src/render`; any catalogue, status or wire change
(the `touch` flag, the asp's range, a disable field); Deadly Arts G (the
hexes, 11) and H (the stepping hexes and the signets, 9), Shadow Arts (I,
J), no attribute (K); the renderer's own pieces: the shot sprite of attack
skills, the damage floats and their earth tint, the knockdown pose, the
interrupt cue, the Crippled, Poisoned and Deep Wound cues, the strip motes,
the double-strike second star.
