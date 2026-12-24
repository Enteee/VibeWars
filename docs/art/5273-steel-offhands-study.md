# Steel daggers study: Dagger Mastery board C, the off-hands out of order

Study for #5273's Assassin slice, board C: the seven Dagger Mastery
off-hand attacks whose `chain.follows` is not `"lead"`. It is the third
Assassin board, completes Dagger Mastery (13 + 8 + 7 = 28), and stacks
on board A (`5273-steel-daggers-study.md`, the chain) and board B
(`5273-steel-duals-study.md`, the duals): it takes A's thrust, shadow,
landing, latch and band rules unchanged, B's dual as what Moebius
Strike follows, and adds only what an off-hand that arrives without a
lead needs. It is a study: a doc, a board and the script that
regenerates both; nothing here is in the game yet
(`apps/web/src/render/signatures/assassin.ts` holds A's seven leads).

- Board: `5273-steel-offhands-study.png` (1076 x 5134, 1437 KB), drawn
  by `scripts/assets/5273-steel-offhands-study.mjs` at 2 px/unit (bodies
  28 px), with close-ups at 2.6x and game-zoom panels at 1 px/unit.
- Kit: `scripts/assets/steel-offhand-vocab.mjs`, stacked on B's
  `steel-dual-vocab.mjs` (and through it A's `steel-dagger-vocab.mjs`
  and the Warrior's whole kit), borrowing the venoms' smear, the
  payoffs' return, F's `fallenAt`, the pounces' knock ring and the
  Arcane kit's hex halo. It changes nothing it borrows.
- Skills: `packages/game-core/src/skills/catalog/assassin.ts`, line
  numbers from `origin/main` `95e6be6386` (the issue's).

The epic's Steel line is "white steel, motion blur, … assassin shadow".
Board C spends them on one question: how a hit reads as step two when
step one never happened, so that B's duals still read as following it.

## Family language

The Assassin hits in sequence. A set the first two steps: **the lead
opens, the off-hand answers**; B the third: **the dual spends what the
answer closed**. C's seven are off-hands that **something other than a
lead let in**: the foe was down (Falling Spider, Falling Lotus Strike),
the foe was hexed (Black Spider Strike), she was enchanted (Golden
Phoenix Strike), her last step was a dual (Moebius Strike) or an
off-hand (Repeating Strike), or nothing at all was asked (Golden Skull
Strike). The server tests the condition and misses the attack out of
sequence otherwise (`weapon-attack.ts:1691-1697`, `chain.ts:28-31`), so
**a landed hit proves the condition**, as A's answer proves its lead.
Each has A's four beats: the wind-up is the renderer's pose; the thrust
is ours; the land is the bolt; the payoff is an earlier board's mark, or
nothing.

- **The thrust** (every land). A's thrust from A's `offHand` (0.75 rad
  left of the line, the low side on screen), the blade at full stretch
  with its three blur strokes, and under it A's shadow, charcoal
  `#24262e` rimmed in A's edge. The role is the skill's,
  `chain.role: "off-hand"` on all seven, catalog data (§ Decisions, A's
  4).
- **The bolt** (every land on a standing foe). A's latch, 8.4 u, iron
  2.6 u with the steel core and the lit line, laid level across the
  landing's mouth along its tangent, **on an uncut rim: no notch under
  it**, because no lead cut one. The latch is the off-hand's first read
  at body scale (A § Family language, "which hand is the read"); the
  notch, 5 px at game zoom, is its second. C keeps the first read and
  drops the second: at game zoom a bolt is an answer, so B's dual
  follows it as it follows an answer; up close the whole rim says step
  one never happened. The renderer's gold star at the rim beside it.
  Its ends are cut at any body's bar band, A's third floor rule.
- **The eye** (the condition's accent). One iron ring, 2.8 u across
  with A's lit line, on one end of the bolt, saying what let the
  off-hand in: **at the up-screen end for the foe's hex**, the end
  nearest the renderer's halo over the head (Black Spider Strike);
  **at the down-screen end for her own enchantment**, the end toward
  the renderer's brass ring at her feet (Golden Phoenix Strike, Golden
  Skull Strike when the Daze landed). Where the bolt lies level the hex
  takes the end away from her and the enchantment the end toward her.
  No eye when the chain let it in (Repeating Strike, Moebius Strike) or
  nothing did (Golden Skull Strike unenchanted). Position carries the
  meaning; no new colour does (§ Decisions, 2).
- **The stoop** (the land on a foe already down: Falling Spider,
  Falling Lotus Strike). The renderer draws the foe lying
  (`knockdownRemaining`), so A's chest point is nowhere: the landing
  moves to the lying pose's near side, F's `downAt`, 5 u under the
  foe's centre and 9 u toward her, and A's thrust comes down to it with
  its shadow. The bolt lies **flat on the body, level on the screen**.
  With the foe due north of her at reach that landing sits on her own
  r+8 line, so it slides on toward her, 0.2 u at a time and 4 u at
  most, until the flat bolt lies in no band; past that, nothing of
  ours. The lying pose is the accent and there is no eye. No slam: nothing
  here knocks down.
- **The riders**, borrowed: the venoms' smear from the entry on
  `applied` `poison` (Falling Spider, Black Spider Strike); the payoffs'
  return, the blue star at her grip with two motes, on
  `ImpactFrame.energy` (Falling Lotus Strike); A's spokes and small
  stars to every adjacent foe the frame lists as a hit (Golden Phoenix
  Strike); E's crit flash on `critical` (all seven). The Daze is the
  renderer's cue, as A decided for Temple Strike.
- **The elite hairline.** Moebius Strike and Golden Skull Strike lay A's
  gold along the blade's back and 1.1 u out along the bolt, as Temple
  Strike's. Never the only read.

**Which hand is the read.** As A: the side the thrust comes from, the
dark streak under it, and the latch. The eye is a dot at game zoom and
the second read; nothing per skill is smaller than the latch; the bar
names the skill.

**The shadow holds four lines**, as A: not Dark's, not Arcane's, not
red, one accent in one place. The eye is iron and A's edge, so that the
hex's violet and the ring's brass stay the renderer's.

## Beside boards A and B

- **A's answer and C's bolt** are one latch. They differ by the notch
  under it, which is a lead's cut redrawn from the answer's own hit
  because that hit proves the lead (A § Decisions, 1). C's hit proves no
  lead, so C draws no cut. Both land at A's landing, turned by A's
  rules, so an answer, a bolt and a dual on one foe share one point.
- **B's dual** draws nothing of the mark it followed and never assumes
  it on the frame (B § For the renderer, § Gaps). A C → B pair therefore
  reads as a chain by sequence at one landing, the bolt then the two
  blades, exactly as an A → B pair does. Nothing in B changes.
- **Moebius Strike** follows a dual (B § Decisions, 9: "C's Moebius
  Strike takes the dual as what it follows"). The dual leaves no notch
  and no latch, so Moebius's land is the bolt.
- **The Warrior's kit** through A: the spokes, E's crit, F's `downAt`
  for the stoop, I's twin pass for the reads apart.
- **The venoms, the payoffs, the pounces**: the smear, the return and
  the knock ring are those boards' and keep their timings; C places
  them, it does not redraw them.

## The seven

Values at rank 12 (`atTwelve`). "Fields" are what the look keys on; a
field the frame lacks is in § For the renderer, named and cut. All seven
are `chain.role: "off-hand"`, `weapon: "daggers"`, 1 strike, 0 s
activation, single-enemy melee, 5 Energy but Golden Skull Strike's 10.

| Skill (catalog)                           | Follows, requires; recharge                           | Fields                                                                    | Look                                                                                                     |
| ----------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Falling Spider (`:676-720`)               | nothing; target knocked down; 8 s                     | targeted hit `damage` > 0 on a lying foe; `applied` `poison`; `critical`  | the stoop; the venoms' smear from the entry; E's crit                                                    |
| Falling Lotus Strike (`:1823-1862`)       | nothing; target knocked down; 8 s                     | targeted hit `damage` > 0 on a lying foe; `ImpactFrame.energy`            | the stoop; the payoffs' return at her grip                                                               |
| Black Spider Strike (`:1652-1697`)        | nothing; target hexed; 8 s                            | targeted hit `damage` > 0; `applied` `poison`; `critical`                 | the bolt with the hex's eye, up; the smear; E's crit                                                     |
| Golden Phoenix Strike (`:1379-1435`)      | nothing; caster enchanted; 8 s                        | targeted hit `damage` > 0; each adjacent foe a hit, not `targeted`        | the bolt with her enchantment's eye, down; A's spokes and small stars                                    |
| Repeating Strike (`:2160-2195`)           | an off-hand; 0 s, +15 s on a miss                     | targeted hit `damage` > 0; `critical`; on a miss `ImpactFrame.lengthened` | the bolt alone; E's crit; the miss is the renderer's word, the 15 s her bar's                            |
| Moebius Strike (`:318-355`, elite)        | a dual; 2 s                                           | targeted hit `damage` > 0; `critical`                                     | the bolt with the hairline; the recharge of her other attacks has no event (cut)                         |
| Golden Skull Strike (`:3046-3092`, elite) | nothing; nothing (the Daze needs her enchanted); 15 s | targeted hit `damage` > 0; `applied` `dazed` iff enchanted                | the bolt with the hairline; the eye, down, exactly when `applied` holds `dazed`; the renderer's Daze cue |

Rows 1 to 7 are the seven, each with the land, the rider or the other
case, the case left, and a game-zoom or close-up panel. Row 8 draws the
land's alternatives once and rejects them; row 9 the reads apart; row
10 the stack; rows 11 and 12 the floors and reduced motion.

## Decisions on the open points

1. **The out-of-order mark: the latch on an uncut rim, the bolt.** Not
   A's answer as it stands (the notch claims a lead's cut that nothing
   proves) and not a broken latch (a half latch is a 4 u stroke that
   reads as the blur at game zoom, and a broken thing reads as a failed
   thing, which is the renderer's miss word's read). The latch alone
   claims exactly what the hit proves: an off-hand landed. Row 0 shows
   A's answer, the bolt and B's dual after either at game zoom; row 8
   the two alternatives drawn and rejected.
2. **The four entry conditions, one accent each, no new colour.** The
   eye's position for the two states a body wears: up toward the halo
   for the foe's hex, down toward the brass ring for her enchantment
   (rows 3, 4, 7). The stoop for the foe already down: the landing moved
   to F's `downAt` and the bolt laid flat (rows 1, 2). Nothing for the
   two chain conditions (follows a dual, follows an off-hand): the chain
   let them in, not a state, and the bolt alone says so (rows 5, 6). A
   coloured eye (the halo's violet, the ring's brass) is drawn once in
   row 8 and rejected: two new colours on a steel mark, one across the
   family line the shadow holds, the other a hair from the elite's gold.
   **Falling Spider and Falling Lotus Strike read apart by rider
   alone**: the same stoop, then green on the foe (the smear) or blue on
   her (the return). Different body, different colour, one glance (row
   2). Before the rider lands they are one strike, and the bar names it.
3. **Moebius Strike: the bolt, nothing more.** It follows a dual, which
   leaves no notch, so its land is the bolt with the elite hairline. It
   is both an answer and a new opening and needs nothing drawn for
   that: every off-hand lets a dual follow, so the loop closes by the
   chain's own rule (row 6: dual, Moebius, dual). The 50 % test and the
   recharge of her other attack skills push no event (`recharge-others`
   emits nothing, `effects.ts:4370-4380`): **cut**. Her bar shows it to
   her; the foe cannot see it and has nothing to play around. Not a
   game-core ask.
4. **Repeating Strike at 0 s: one bolt per landing, the newest.** Each
   bolt lives 400 ms and fades 300 ms; A's landing is the same point for
   the same two bodies, so a hit every 0.5 s redraws the bolt over the
   old one and restarts the still. **The cap**: one thrust and one bolt
   per foe at a time, the blur restarts, nothing accumulates. While the
   foe steps the landing moves with the bodies: the old bolt fades where
   it was and the new one stands at the new point, at most two visible
   and never longer than the fade (row 5). **The miss**, the one a
   player plays around: nothing of ours on the foe (A's decision 3), the
   renderer's arc and word. The 15 s reaches the client as
   `recharge-lengthened` on her, `ImpactFrame.lengthened`
   (`effects.ts:4294`), and her bar shows it. No mark on either body:
   cut as a look, not a gap, since the bar is the tell.
5. **Elites: the hairline** as A and B placed it, along the blade's back
   and 1.1 u out along the bolt, on Moebius Strike and Golden Skull
   Strike. Golden Skull Strike has no bonus damage: the bolt with the
   hairline is the whole strike, and the eye comes and goes with
   `applied`.
6. **Reads apart** (row 9): from A's answer by the notch (the second
   read); from B's dual by the latch (a dual never has one); from
   Warrior I's twin pass by length and count (two long strokes of one
   sword crossing on the body against one short thrust and a latch);
   from the Ranger pounces by the moment (their knock ring is the fall
   itself, dust widening under the body; the stoop lands on a body that
   was already down, no ring, no print).
7. **Reduced motion** as A § Reduced motion: one frame held 300 ms, no
   travel, no shake. The bolt and the stoop are stills already; the
   smear and the spokes are drawn whole at once; the run is one bolt
   restarted (row 12).
8. **Cut, with no tell**: every bonus and amount (+30, +31, +26, +17, 26
   splash, ~10 Energy, 17 s, 10 s); Golden Phoenix's forced miss when
   unenchanted and Falling Spider's and Black Spider's out-of-sequence
   miss (the renderer's arc and word; A's decision 3); whether the foe
   is still hexed or still down after the hit (the renderer's own
   state art). Nothing of ours reads the snapshot: the hit is the only
   proof.

## Reads apart

- **The bolt against A's answer** (row 9, panel 1; row 0): one latch;
  the notch under A's is the whole difference and is the second read.
  By design, since B's dual must follow either.
- **The bolt against B's dual**: the dual is two blades meeting at one
  landing with the stars by count and no latch. An off-hand is the
  latch, in order or out; a dual is never one.
- **The stoop against a Ranger pounce and F's smash on the fallen** (row
  9, panel 2): the pounce's knock ring is the knockdown's own moment,
  dust from r+1 to r+6.5 under the falling body; F's smash on the fallen
  is the hammer's trail and print on the lying pose. The stoop is a
  short dagger and a flat latch on a body that was already down, no
  ring, no print.
- **The bolt against I's twin pass and a plain stab** (row 9, panel 3):
  the twin pass is two long strokes of one sword crossing on the body;
  a plain stab is the renderer's arc and star with nothing of ours. The
  bolt is A's off-hand: a short thrust, the dark streak under it, the
  latch.
- **The two eyes and the hairline** (row 9, panel 4): up toward the
  halo, down toward the ring, and the gold line that says elite. Each a
  dot or a hair at game zoom, never alone: the latch is under every one
  and the bar names the skill.
- **Golden Skull Strike against Temple Strike** (row 7, panel 4): the
  same hairline, the same Daze; Temple's latch has a notch under it (a
  lead cut it) and no eye, Skull's has no notch and the eye.
- **Falling Spider against Black Spider Strike**: both put green on the
  foe; one foe lies under a flat bolt with no eye, the other stands
  under a halo with the eye on the bolt.

## The stack

Row 10. **The whole chain on one foe in 1.5 s**: a lead (its notch),
a bolt that followed something else (Black Spider Strike on a hex) and
B's dual, at one landing (A's rule from the two bodies), so the stills
stack on one point and the newest is on top; three marks, no clutter,
because nothing of ours is ever held. **Two Assassins on one foe**: a
lead from the west, Golden Phoenix Strike from the north-east, each
landing turned clear of the other's band through `others`; two
landings, two reads, her eye at her bolt's lower end toward her ring.
**The foe due north of her**, standing and down: his r+8 line lies in
her bar band's column. Standing, A's landing turns the shorter way
round until the bolt's ends clear both bodies; the eye follows the
bolt's upper end; where no turn clears, nothing of ours. Down, the
stoop's landing sits on her r+8 line and slides toward her until the
flat bolt clears it; A's blade stops at her line. **The Assassin due
north of the foe**:
the landing turns to a flank, the bolt lies along it, the thrust comes
down the screen and is cut where it would enter his band.

Folded into skill rows: Spider and Lotus side by side (row 2), Golden
Phoenix's cluster with the spokes (row 4), the run while the foe steps
(row 5), the loop dual → Moebius → dual (row 6), Golden Skull on a
casting foe (row 7).

## Floors

Row 11, the kit (the bolt with the hex's eye; the stoop with the smear)
on the four shipped floors A and B tested: heavenly ground, wet sand,
Training Ground grass, the hall. The latch and the eye are lit steel
and owe the floor nothing; the shadow is A's and holds by its rim on the
hall and by its own dark on heavenly ground; the flat bolt on the lying
pose reads against the pose's grey on every floor.

The band rules are A's, with one of the stoop's own:

1. The landing turns about the foe in 0.1 rad steps, the shorter way,
   at most 2.2 rad; when neither way clears, nothing of ours.
2. The blade turns toward the landing's inward normal in 0.1 rad steps.
3. Whatever still enters a band is cut at the band's edge: the blade,
   the blur, the shadow, **and the bolt's ends**, each end drawn back
   toward the mouth in 0.2 u steps until it is clear (`cutAtBand`). An
   end that carries the eye is drawn back by the eye's reach, 1.95 u
   (its 1.4 u radius and half its iron), so the ring never crosses a
   band either.
4. The stoop's landing is below the foe's own line always, but with the
   foe due north of her at reach it sits on her r+8 line, in her band:
   it slides on toward her in 0.2 u steps until the flat bolt's mouth
   and both ends are clear of every band, hers, the foe's and the
   neighbours' (`fallenLanding`); past 4 u of slide, nothing of ours.

Measured over 360 facings at 39 u (the script prints it): the off-hand
landing is blocked on 37 facings (10.3 %, A's figure, the same point);
a bolt's end is cut at a band on 32 facings, the foe near due north or
due south where the tangent runs toward a column. The stoop's landing,
counted on every facing since it is its own, slides on 35 facings, the
foe within about 17° of due north, by 1.4 u at most, and is blocked on
none. The stoop's landing is 30 u from her and inside the foe's r on
the lying pose's own footprint; the thrust's hilt stays outside her
rim.

## Reduced motion

One frame held 300 ms, no travel of ours, no shake (A § Reduced
motion). The bolt is a still already: the thrust at full length with
its blur as still strokes, the shadow, the latch and the eye. The stoop
the same. The smear is drawn at its full run at once (the venoms' own
rule), the return with its motes in place, the spokes at full length
(A's rule for Jungle Strike). Repeating Strike's run is one bolt
restarted, with no blur travel. The lying pose, the Daze cue, the halo
and the rings keep the renderer's rule.

## For the renderer

Hooks per skill id, from what `signatureStrikeOf`
(`combat-feedback.ts`) already builds. No wire field, no game-core
change, no protocol bump, no new hook. Every art that draws at the hand
sets `casterBounds`; Golden Phoenix Strike sets `hitBounds` for the
spokes, as Jungle Strike does. 1A2 (#5851) adds the latch to
`steel-daggers.ts` as `answer`; C's bolt is that latch without the
notch and shares its geometry.

- **The chain and the conditions, confirmed.** `chainAllows`
  (`chain.ts:28-31`) passes a `follows` of `undefined` always and
  otherwise needs the attacker's mark on the foe to carry that role; it
  does not test `requires`, which `weapon-attack.ts:1691-1697` tests
  with `stateHolds` (target knocked down, target has a hex, caster has
  an enchantment). A failure of either pushes `attack-missed` with
  `reason: "out-of-sequence"`, the only reason string there is
  (`effects.ts:285-287`); Energy is spent; the recharge ends at once
  but for any lengthening (`simulation.ts:6350-6358`). So a landed hit
  of these seven proves its condition, and the renderer reads the
  condition from the skill id and `damage` > 0, never from the
  snapshot.
- **What the frame carries, confirmed.** `ImpactHit`
  (`skill-signatures.ts:297-365`): `at`, `facing`, `tall`, `damage`,
  `targeted`, `critical`, `applied`, `removedIds`, `knocked`,
  `enchantments` (the foe's count, from the snapshot, not hers). No
  flag says the foe was down or hexed before the hit, or that she is
  enchanted. `ImpactFrame` (`:367` on): `caster`, `casterFeet`, `hits`,
  `energy` (an `energy-gain` on her, `arena-scene.ts:5543`),
  `lengthened` (a `recharge-lengthened` on her), `casterApplied`. The
  snapshot's `knockdownRemaining` (`p2p.ts:697`) and `statuses`
  (`:716`, no category on a `WireStatus`, `:769`) are the renderer's
  for the lying pose and the rings; nothing of C reads them.
- **Whose body, what radius**, as A: every hit of the seven is a foe
  at `ACTOR_RADIUS`; the hand is `ImpactFrame.caster`, the off-hand side
  geometry from `casterFeet` toward the hit, `handOf(…, OFF_HAND)`
  (`steel-daggers.ts:117`, `:62`) through `sideOf` (`:122`).
- **The role**: `getSkill(skillId).attack.chain.role === "off-hand"`
  on all seven, a per-skill constant.
- **The band**: the landing and the blade as A (`landingOf` `:214`,
  `thrustOf` `:252`), against every body on the frame; the bolt's ends
  cut by the same `inBands` (`:127`) test, in 0.2 u steps toward the
  mouth, the end that carries the eye by the eye's reach (1.95 u); the
  eye on the end as cut. The stoop's landing slides toward `casterFeet`
  in 0.2 u steps until the level bolt's mouth and ends pass the same
  test, 4 u at most; past that the stoop draws nothing.
- **The eye's end**: of the bolt's two ends the one with the smaller
  screen y for `"hex"`, the larger for `"enchantment"`; when their y
  differ by under 0.01 u (the bolt level), the hex takes the end
  farther from `casterFeet` and the enchantment the nearer.
- **`assassin.falling-spider`**: `impact`: for the targeted hit
  (`damage` > 0), the off-hand thrust from `caster` to the stoop's
  landing (the hit's `at` + 5 u down the screen + 9 u toward
  `casterFeet`, slid on toward `casterFeet` clear of every band, § For
  the renderer, the band), its shadow, the bolt level on the screen at
  that landing, 400 ms from `ImpactFrame.age` then the fade; on `applied`
  containing `poison`, the venoms' smear from the landing over 500 ms;
  on `critical`, E's crit flash. The lying pose is the renderer's, from
  the snapshot, and is already drawn when the hit arrives.
- **`assassin.falling-lotus-strike`**: as above without the smear; on
  `ImpactFrame.energy`, the payoffs' return at the off hand (`caster`
  side, from `casterFeet`) with its motes along the blade's line, once
  per strike. A lying foe's line is low enough to cover the hand of an
  Assassin due west of it, so the star slides aside from the foe, 8 u at
  most, until it clears the band; behind the foe's bar it is left out.
  The amount is the float's.
- **`assassin.black-spider-strike`**: `impact`: for the targeted hit,
  the thrust, the shadow, the bolt with the `"hex"` eye; on `applied`
  containing `poison`, the smear; on `critical`, E's crit. The halo is
  the renderer's.
- **`assassin.golden-phoenix-strike`**: `impact`: for the targeted hit,
  the thrust, the shadow, the bolt with the `"enchantment"` eye; the
  spokes from the targeted hit's `at` to every other hit's `at` with a
  small star at each, ground art, `hitBounds` round every hit; the
  neighbours take no latch. On `critical`, E's crit at the landing. The
  brass ring is the renderer's.
- **`assassin.repeating-strike`**: `impact`: for the targeted hit, the
  thrust, the shadow, the bolt; no eye; on `critical`, E's crit. A new
  frame for the same foe replaces the previous one's still (one bolt per
  foe). `ImpactFrame.lengthened` draws nothing.
- **`assassin.moebius-strike`**: `impact`: for the targeted hit, the
  thrust and the bolt with the elite hairline on blade and latch; no
  eye; on `critical`, E's crit. Nothing for the recharge.
- **`assassin.golden-skull-strike`**: `impact`: for the targeted hit,
  the thrust and the bolt with the elite hairline; the `"enchantment"`
  eye exactly when `applied` contains `dazed`; on `critical`, E's crit.
  The Daze cue, the cut cast bar and the word are the renderer's.
- **With the Assassin gone** (`caster` and `casterFeet` undefined): the
  bolt alone with its eye (the eye's level case falls to the up-screen
  end for both), the riders on the foe, no thrust or shadow, no return;
  as A's decision for the answer.
- **Timing**: thrust and bolt 400 ms, then the fade to 0.7 s; the blur
  fades over the 400 ms; the smear 500 ms; the return's motes over the
  400 ms; the spokes with the land.
- **Nothing reaches r+8 but by the rules above**: the tip at r-3 in and
  3 u up, or at the stoop's landing 5 u under the centre, slid clear of
  a band; the latch's ends 4.2 u either side of the mouth, cut at a
  band; the eye on an end, cut by its reach;
  the star on the landing's normal; the blur behind the hilt; the shadow
  2.8 u below the blade; the spokes between feet and rim; the return
  inside her r+1.

### Gaps, named

Each needs data the client lacks. None is added; each is cut.

- **Whether the foe was down or hexed, or she enchanted, before the
  hit**: not on the frame. Not needed: the landed hit proves it, and the
  eye and the stoop key on the skill id and `damage` > 0. Golden Skull
  Strike, which hits either way, keys its eye on `applied` instead.
  Never from the snapshot or the pose.
- **Moebius Strike's 50 % test and `recharge-others`**: no event
  (`effects.ts:4370-4380`). Cut; her bar is the tell to her and the foe
  has nothing to play around. Not asked for.
- **Repeating Strike's 15 s**: on the frame as `lengthened`, and drawn
  as nothing: her bar shows it. Cut as a look. The signets study's
  "flick" for `recharge-lengthened` is not borrowed here.
- **Whether the foe still bears a dual or off-hand mark** (B's gap for
  Moebius Strike and Repeating Strike): `Combatant.chainMarks`, server
  only. Not needed: the hit proves it; a refused hit is the renderer's
  word. Not asked for.
- **Which neighbour Golden Phoenix Strike's splash reached**: every one
  is a hit on the frame, so the spokes and the band test cover them. A
  neighbour not hit is not drawn to.
- **Unblockable, bonus damage, the splash's 26, the Energy, the Poison's
  17 s, the Daze's 10 s**: amounts and server tests with no field. Cut.
- **Golden Phoenix Strike's forced miss and the out-of-sequence
  misses**: `attack-missed` with `reason: "out-of-sequence"`, carried as
  the renderer's word and arc. Nothing of ours (A's decision 3).

### Slice cut

Lane `area:render-4`, after 1B2.

- **C1, the stoops and the plain bolt** (rows 1, 2, 3, 5): Falling
  Spider, Falling Lotus Strike, Black Spider Strike, Repeating Strike.
  The bolt (1A2's latch without the notch), the `"hex"` eye, the stoop's
  landing and its level bolt, the venoms' smear and the payoffs' return
  as borrowed payoffs, the one-bolt-per-foe replacement. Four skills.
- **C2, the enchanted and the elites** (rows 4, 6, 7): Golden Phoenix
  Strike, Moebius Strike, Golden Skull Strike. The `"enchantment"` eye,
  the spokes with `hitBounds`, the hairline on blade and bolt, the eye
  keyed on `applied`. Three skills; needs C1's bolt and eye.

## The Assassin board plan

Confirmed as A and B left it; nothing moves into or out of C. Dagger
Mastery is complete at 28: A's 13, B's 8, C's 7. What later boards take
from C: the bolt for any off-hand without a lead outside Dagger Mastery
(Critical Strikes' and Deadly Arts' off-hands, boards D and F, where
their `follows` is not `"lead"`); the eye's two positions for any mark
that must say "the foe's state" or "mine" in steel; the stoop's landing
for any dagger that strikes a foe already down.

## Out of scope

- Boards D to K and their slices. The plan above is confirmed, not
  drawn.
- The renderer's own pieces: the figure, the weapon pose and its
  alternation, the orange arc, the swing flash, the gold star, the crit
  tint, the lying pose, the category rings and the hex halo, the
  enchantment ring, the Dazed and condition cues, the cast bar and its
  cut, the lock layer, the floats and the combat log.
- Any game-core or wire change, including a "was down", "was hexed" or
  "caster enchanted" flag, a `recharge-others` event, a chain mark on
  the wire, an unblockable flag.
- Paragon and Dervish. Sound, mechanics and game code.
