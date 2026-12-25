# Steel hexes study: Deadly Arts board G, the hexes

Part of epic #5273, the Assassin slice: the seventh Assassin board
(`5273-steel-daggers-study.md` § The Assassin board plan, "G, the hexes
(11)"). It settles the eleven Deadly Arts hexes that do not shadow step
when cast: Shroud of Silence, Expose Defenses, Enduring Toxin, Mark of
Death, Siphon Speed, Assassin's Promise, Shameful Fear, Mark of
Insecurity, Augury of Death, Siphon Strength and Scorpion Wire. The halo,
D's hand back, F's palm, the floats, the cues, the lying pose and the bars
are taken as they are. Built by `scripts/assets/5273-steel-hexes-study.mjs`
on `scripts/assets/steel-hex-vocab.mjs`, which stacks on the crit-ward
vocabulary (E) and borrows the palm from the thrown vocabulary (F).

**The counts hold.** Eleven here, nine on H. Augury of Death and Scorpion
Wire stay on G: the step is a later trigger's, not the cast's, and the cast
lands a worn mark like any other hex. H keeps the three that step on cast
(Shadow Prison, Shadow Fang, Dark Prison), the four signets, Way of the
Empty Palm and Deadly Paradox.

**Checked first.** The renderer gives every hex the same halo, the open
violet hexagon above the bar turning once in 8 s (`body-rings.ts:35`,
`:266`, `:287`; drawn `arena-scene.ts:6699`): it stays under G and says
_hex_; G says _whose_ and _which_. Every hex begins with `status-applied`
(`effects.ts:171`) under its id with the Assassin as source and ends with
`status-expired` (`skills/tick.ts:111`) or `status-removed`. The frame's
`worn` is every status id on the body, bare ids and nothing else
(`arena-scene.ts:6529`; the wire carries `{id, endsAt, durationSeconds}`,
`match-view.ts:701`, no source). There is no renderer step cue: nothing
plays on `shadow-stepped` by itself, only a signature that draws the
frame's `step` (today Consume Corpse, `dark-corpse.ts:219`). Assassin's
Promise's payoff message has no hits, only `energy` on her
(`combat-feedback.ts:444`). Enduring Toxin's renewal resets a clock and
sends nothing (`status.ts:5174`).

![Board G](5273-steel-hexes-study.png)

## Family language

Row 0. One shape, eleven tips, all charcoal and iron under the renderer's
violet; steel on the two that cut and the one honed against the foe.

- **The scar.** Steel's hex on a foe is the seep's charcoal (E, decision
  5): a cut along the foe's rim, 6 u long and 2.9 u wide, 4.6 u out past
  the enchantment ring, with E's thin iron line on it. Shorter than the
  hone's 7.5 u, so four fit the lower left quarter 2.4 u apart. The four
  elites (Shroud of Silence, Assassin's Promise, Mark of Insecurity, Siphon
  Strength) carry E's gold hairline along the outer side.
- **The slots.** Seeping Wound keeps E's place at the lower right, slot 0.
  G's scars run left from it along the bottom: slot 1 straight under the
  body, then 0.45 rad a step, four at most (`SCARS_MOST`). Screen-fixed, as
  E's hones: the frame names no neighbour, so nothing slides for a
  stranger. Each art finds its own slot from `worn` in catalog order
  (`scarsOf`), so eleven arts agree with no neighbour named; a mark making
  room for a new one shifts as a whole and keeps its shape.
- **The landing.** The cast's one hit draws the cut out along the rim over
  300 ms as the halo appears, the tip in the last fifth. No spring, no
  flash: a hex is laid, not thrown.
- **The tips.** The seal (Shroud, a charcoal bar across the leading end);
  the guard parted (Expose Defenses, a 1.8 u gap at the middle); the drip
  tail (Enduring Toxin, three beads off the tail, four and farther apart
  while the foe moves); the cross-cut (Mark of Death); drawn thin with a
  motion-grey streak pulled off the tail (Siphon Speed); the hook, the
  leading end turned 2.6 u in on the body (Assassin's Promise); two ticks
  running off the tail, lit while the foe moves (Shameful Fear); the scar
  frayed to three dashes under one hairline (Mark of Insecurity); a steel
  point 2.8 u long at the leading end aimed at the body (Augury of Death);
  the edge turned, lit steel along the inner side (Siphon Strength); a thin
  wire run 5.2 u on from the leading end to a barb (Scorpion Wire). Each
  differs in shape, not tone.
- **Hers.** What she whets sits at her lower right (E's hones); what she
  takes sits at her lower left: Siphon Speed's haste, a grey streak 7 u
  long with a steel head, worn; and the Promise paid, the hook in energy
  blue flaring to spark for 300 ms.
- **The two that fire.** Augury of Death: the point driven in, steel from
  the scar through the rim with a spark where it crosses. Scorpion Wire:
  the wire taut and lit, then snapped at its middle with a spark, two lit
  ends left. Both 300 ms, the scar fading under them as the hex ends.

Palette: E's charcoal `#24262e` with the iron line, steel and edge on the
point, the turned edge and the haste's head, the motion grey on the two
streaks, the energy blue on the Promise alone, the hairline's gold. No
violet (the halo's), no green (the venoms'), no red (the seep's bead and
the Deep Wound cue keep it).

## Beside boards

- **A, the daggers**: the dagger at rest in each hand; the thrust and its
  star for the two rows that show an attack on a hexed foe.
- **D, the crits** (`5273-steel-crits-study.md`): the hand drawn back as
  Shroud of Silence's cast, D2's `PALM_CAST`; the star under an attack.
- **E, the worn marks** (`5273-steel-crit-wards-study.md`): the hone's
  place and step (`honePlace`), the charcoal and the iron line, the elite
  hairline, the seep in slot 0, the halo as the study draws it. E's rule
  for the one shared corner, where a foe who is an Assassin wears a hone
  and the seep at one place, stands.
- **F, the palms** (`5273-steel-thrown-study.md`, decision 3): the flat
  palm over nothing for Shroud of Silence, `palmLand` with no mark under
  it; the self-disable that reaches no frame (F gap 2).
- **I, the steps**: owns the steel step. G's two payoffs draw nothing for
  the step (decision 3).

## The eleven

Numbers from `packages/game-core/src/skills/catalog/assassin.ts` and
`skills/statuses/assassin.ts` on `origin/main` `a1f723093d` (2026-12-25),
rank 12. All Deadly Arts, one foe, no signature today.

| Row | Skill                      | Type, numbers                                                                                                    | What G draws                                                        | Keys                                            |
| --- | -------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ----------------------------------------------- |
| 1   | Shroud of Silence (elite)  | touch, 10e, 0.75 s, 30 s; no spells 5 s (`:725`, status `:154`); her spells disabled 15 s                        | D's hand back; F's flat palm, the scar drawn out under it; the seal | `cast`; `applied`                               |
| 2   | Expose Defenses            | spell, 5e, 1 s, 25 s; unblockable by her 9 s, ends on her death (`:754`, `:159`)                                 | the scar parted                                                     | `applied`; worn                                 |
| 3   | Enduring Toxin             | spell, 5e, 0.25 s, 10 s; -4 pips 5 s, renewed 5 s while moving (`:779`, `:167`)                                  | the drip tail; stretched while the foe moves                        | `applied`; worn, `moving`                       |
| 4   | Mark of Death              | spell, 10e, 0.25 s, 20 s; heals halved 8.8 s (`:797`, `:173`)                                                    | the cross-cut                                                       | `applied`; worn                                 |
| 5   | Siphon Speed               | spell, 5e, 1 s, 30 s; foe x0.67, her x1.33 by a linked status, 13 s (`:2238`, `:184`, `:192`)                    | drawn thin with the streak on them; the haste at her lower left     | `applied`; worn on both (`siphon-speed-haste`)  |
| 6   | Assassin's Promise (elite) | spell, 5e, 0.75 s, 45 s; on the bearer's death 17 energy and all recharged, 13 s (`:2299`, `:205`)               | the hook; paid: the hook in blue flaring at her lower left          | `applied`; worn; `energyOnly`, `energy`         |
| 7   | Shameful Fear              | spell, 10e, 1 s, 10 s; foe x1.1; 17 a second while moving (`:3147`, `:438`)                                      | two ticks off the tail, lit while the foe moves; the pulse declined | `applied`; worn, `moving`; `takes`              |
| 8   | Mark of Insecurity (elite) | spell, 5e, 1 s, 10 s; -4.2 pips, enchantments and stances expire x1.52, 21 s (`:3369`, `:576`)                   | the scar frayed to three dashes                                     | `applied`; worn                                 |
| 9   | Augury of Death            | spell, half range, 5e, 1 s, 20 s; under 50%: Deep Wound 17 s and the step, 29 s (`:3407`, `:589`)                | the point; fired: driven in through the rim                         | `applied`; worn; the fired message's hit        |
| 10  | Siphon Strength (elite)    | spell, 10e, 1 s, 10 s; their attacks -41, her crits +50%, ends on her death, 17 s (`:3496`, `:637`)              | the edge turned on the inner side                                   | `applied`; worn                                 |
| 11  | Scorpion Wire              | spell, half range, no aftercast, 5e, 1 s, 10 s; over 75' apart: the step and knockdown, 17.6 s (`:3553`, `:662`) | the wire to a barb; fired: taut, lit, snapped                       | `applied`; worn; `knocked` on the fired message |

## Decisions on the open points

1. **One shape for twelve.** The scar is the seep continued: the same
   charcoal and iron line at the same 4.6 u, laid in slots that start where
   the seep is. The rule is _charcoal on a foe's lower rim is a Deadly Arts
   hex_; E's seep is its first slot and G's run left from it, so the twelve
   read as one board without E changing. Each hex varies by one tip, the
   thing it does, and never by tone: silence closes the cut, unblockable
   parts it, the toxin drips off it, halved healing crosses it, the slow
   thins it, the promise hooks it, fear runs off it, insecurity frays it,
   the augury points it, weakness turns its edge, the wire runs on from it.
   The hairline marks the four elites as it marks E's. The shared shape and
   the slots are decided here and shipped once, in G1; the slices add tips.
2. **The landings.** Shroud of Silence is a touch: D's hand drawn back
   through the 0.75 s cast (`cast`, D2's `PALM_CAST`), then F's flat palm
   over nothing (`palmLand` with `mark: "none"`), the scar drawn out from
   under its heel. It reads apart from Iron Palm and Mantis Touch by what is
   under the hand, nothing, and by what the hand leaves, a cut. The other
   ten are spells from range with no projectile and no hit damage: the
   message's one hit (`applied` holding the hex) draws the scar out over
   300 ms, the tip last, and the Assassin's cast gets nothing, as F's
   spells. Reduced motion lays it whole.
3. **The two that step her.** G draws the hex's payoff at the foe and
   nothing for the step. Augury of Death: the point driven in, steel from
   the scar through the rim, a spark at the crossing, the Deep Wound cue
   the renderer's. Scorpion Wire: the wire taut and lit for the first third,
   then snapped at its middle with a spark, the fall the renderer's pose.
   The step: the issue took a renderer step cue for granted and there is
   none; `shadow-stepped` sets `stepped` only (`combat-feedback.ts:458`) and
   the frame's `step` (`skill-signatures.ts:407`) is drawn by the one
   signature that chose to (`dark-corpse.ts:219`). Shadow Arts board I owns
   twelve steps and defines steel's; G does not pre-empt it with two. Until
   I ships, her body is moved and the payoff at the foe says why; when it
   ships, the two G2 arts take I's step from its vocabulary, a one-line
   adoption named in the slice. The stack at one body is safe either way:
   the payoff is on the rim slot below the foe, and a step lands her beside
   the foe at body distance, never on the foe's lower rim.
4. **The payoff that is hers.** Assassin's Promise fires on the bearer's
   death, one message under the hex's id with her as source
   (`triggers.ts:433`, `#logFired` `simulation.ts:7102`), `energy-gain` on
   her (`effects.ts:807`) and no hit on anyone (`combat-feedback.ts:444`
   sets `energy`, `hits` stays empty). The art sets `energyOnly`
   (`skill-signatures.ts:488`) and plays at her: the hook in energy blue at
   her lower left flaring to spark, 300 ms. The recharge has no event
   (`effects.ts:3245`) and is the bar's refilling; nothing is drawn for it.
   The worn mark on the foe does nothing at death: the body is the
   renderer's and the scar goes with it. Siphon Speed's haste is
   `siphon-speed-haste` in her `worn`, put there by the link
   (`simulation.ts:5137`) with no message: an `onBody` on that id on her,
   drawn in over its own first 300 ms. Its place is her lower left, the
   mirror of the hone's: what she whets at the right, what she takes at the
   left. The Promise paid uses the same place, so G's two things on her
   never meet E's hones.
5. **The pulse and the silent renewal.** Shameful Fear's per-second message
   (`#pulseStatuses`, `simulation.ts:3243`) carries a damage event only when
   the foe moved. G declines it through `takes`, as E3 declined the seep's:
   the renderer's float and burst stay and no second art plays. The mark
   says the sting itself: the ticks turn to steel's edge while `moving` is
   set. `moving` is the renderer's own read, a unit vector while the body
   moved within 0.15 s (`arena-scene.ts:6521`, `trackMotion` `:6795`,
   `MOVING_SECONDS` `:937`), not a snapshot flag. Enduring Toxin reads
   `moving` the same way: the tail stretches, four beads 2.6 u apart
   instead of three at 1.5. The renewal path (`status.ts:5174`) sets
   `remainingSeconds` and `durationSeconds` and sends nothing. `renewedAt`
   is the renderer's watch (`status-renewals.ts:43`): it ticks when `endsAt`
   jumps forward by a second or more (`RENEWED_BY`, `:13`), so while the foe
   keeps moving it does not move (the clock creeps by one tick a tick), and
   it ticks once when the foe moves again after standing a second. The
   stretch is the live read; the tick is not used. No renewal event is
   wanted.
6. **The quiet ones.** Expose Defenses, Mark of Death, Mark of Insecurity
   and Siphon Strength change what actions do and send nothing of their
   own: the parted scar, the cross-cut, the fray and the turned edge are
   worn marks and only that. What they do shows in the renderer's pieces: a
   thrust that never blocks, a green float that reads smaller, rings that
   run down sooner, softer floats and more of D's stars. Her disable on
   Shroud and Insecurity is the bar's lock (`skill-disabled`,
   `combat-feedback.ts:87`), no frame field, as F gap 2.
7. **Reads apart and the stack.** The scar is apart from the seep by length
   and by having a tip instead of a bead; apart from the hone by being on
   the foe, under the body, with no kind on it. Under one halo the three
   families never share a place: the Necromancer's leech and the Mesmer's
   pane hang at the head, steel's cut lies on the lower rim. Four Assassin
   hexes on one foe take slots 1 to 4 in catalog order whoever cast them;
   the seep makes five. Eight facings change nothing, the slots are
   screen-fixed. The bar line (#5883): every slot is below the body's
   centre, so no scar, tip, tail or wire reaches the band at any zoom. The
   body height r+8 is the halo's, above the bar, not G's.
8. **Floors and load.** An 8v8 with four Assassins hexing one Monk is four
   scars, one halo and at most eleven ids in `worn`; a fifth and later hex
   are worn and not drawn. Row 14 shoots the kit on the four shipped floors;
   row 15 is reduced motion.

## Reads apart

Row 12. The scar beside the seep and the hone at 1.6x; one owner's marks
under one halo (four quiet ones, five with the seep, two tails on a moving
foe); the bar line; the eleven at game zoom in a grid.

- **Against the seep**: same charcoal, same height off the rim. The seep is
  longer (8.1 u), at the lower right, and carries a red bead when it bites;
  a scar is 6 u, under or left of the body, and carries a tip. They are
  neighbours in slots 0 and 1 and read as one board.
- **Against the hone**: the hone is on her, has a lit edge and a kind; the
  scar is on them and has neither. The one shared place, slot 0 on a foe
  who is an Assassin, is E's.
- **Against the ink and the glass**: a Necromancer's leech hangs at the hex
  by the head, a Mesmer's pane hangs beside the head. Nothing of theirs is
  on the lower rim and nothing of steel's is at the head: under one halo
  each family's mark is at its own place and the halo is the one thing
  shared.
- **Against the venoms**: the toxin's tail is charcoal beads; the Ranger
  venoms are green and sit at the wound. No green anywhere on G.
- **Against Impale's blade**: the augury's strike is the one upright steel
  on a hexed foe, as Impale's is on a marked one; Impale's stands its whole
  length out of the foe's chest, the augury's runs from the rim slot
  inward and is gone in 300 ms with the hex.

## The stack

Row 13. Five on one foe at 2.6x; the 8v8; a foe who is an Assassin; game
zoom with bars, a ring and a band.

- Slots are taken from `worn` in catalog order, four at most. Four from
  four sources look the same as four from one: `worn` has no source and the
  halo is one halo. A fifth G hex is worn and not drawn; when one of the
  four ends, the fifth takes its slot and the marks shift as a group.
- A foe who is an Assassin: E's hones climb her right side from the lower
  right, G's scars run left along her bottom from the same corner. Slot 0
  is the shared corner and E's rule for it stands.
- The enchantment ring at r+2.5 and the stance band inside it never reach
  4.6 u out; the scars sit outside both.
- Two tails in neighbouring slots (the toxin's beads off its tail end, the
  fear's ticks off its own) point along the rim in the same direction, so
  the beads of slot n trail into the space before slot n+1's cut, 1.3 u
  short of it when stretched.

## Floors

Row 14, the kit (the seep and three scars on one foe, her haste, a wire
snapping on a fallen body) on the four shipped floors. Heavenly ground:
charcoal is the darkest thing on the cream, the iron line is lost and not
needed; the grey streaks sit close to the floor's grey and the steel head
on the haste carries it. Wet sand: the risk floor; the 2.9 u charcoal
holds at 2 px as the seep's does, the tips are 1.3 u and over for this, and
the 0.6 u wire reads by its barb and its lit snap. Training Ground: the
dark cut is the one piece near the grass's dark and the iron line
separates them. The hall: the charcoal sinks into the stone and the iron
line carries each scar alone, as the smear's rim carried F's flight; the
hairlines, the steel tips and the lit ticks are untouched.

## Reduced motion

Row 15. The scar laid whole at the hit, 300 ms still, no draw-out; the
augury's strike and the wire's snap as one still each, no run and no taut
frame; the Promise's hook in blue held still at her lower left, no flare
growing; the tails still read `moving`, a state, and show the stretched
tail and the lit ticks without animating between the two. The haste is a
still already.

## For the renderer

Checked against `origin/main` `a1f723093d` on 2026-12-25. None of the
eleven has a signature. The frames: `OnBodyFrame` (`skill-signatures.ts:537`:
`worn`, `hexed`, `moving`, `facing`, `clock`, `startedAt`, `endsAt`,
`renewedAt`), `OnBodyEnd` (`:658`), `ImpactHit` (`:298`: `energyGained`
`:328`, `applied` `:330`, `knocked` `:344`), `ImpactFrame` (`:368`:
`energy` `:379`, `casterLost` `:390`, `step` `:407`, `seed` `:433`),
`ImpactArt.takes` (`:442`, applied at `combat-feedback.ts:550`),
`energyOnly` (`:488`).

- **The scar, one `onBody` art on eleven ids.** Registered on each of the
  eleven status ids on the foe. Place: `scarsOf(worn)` gives the G ids
  present in catalog order, four at most; the art's own index in it plus
  one is its slot, `scarPlace(at, slot)`: angle π/2 + (slot−1)·0.45 from
  the body's centre, 4.6 u out, screen-fixed. An id past the fourth draws
  nothing. Shape: the charcoal cut 6 u, the iron line, the tip by id, the
  hairline on the four elites. `moving` (a vector or `undefined`) stretches
  Enduring Toxin's tail and lights Shameful Fear's ticks. `hexed` is true on
  all eleven and is not read (the halo is the renderer's). `startedAt`:
  the draw-out over the first 300 ms when no landing impact ran (a status
  seen first on a late join). `renewedAt` is not read. End: the plain fade
  (`OnBodyEnd`, 300 ms), except under the two fired payoffs (below), where
  the scar fades under the strike in the same 300 ms.
- **The landing, one `ImpactArt` on the ten spell ids.** The cast's message
  under the skill's id carries one hit with `applied` holding the hex
  (`effects.ts:171`): draw the scar out at `at` over 300 ms, the tip in the
  last fifth. `takes`: absent on nine of them. On `assassin.shameful-fear`
  it returns false for the pulse's message (a damage event and no
  `applied`, `simulation.ts:3243`), so the renderer's float and burst stay.
  Nothing else sends under these ids except the three below.
- **Shroud of Silence: `cast` and `impact` on `assassin.shroud-of-silence`.**
  `cast`: D2's `PALM_CAST`, the hand drawn back, 0.75 s. `impact`: F's
  `paintPalm` at open 1 with no mark under it, the scar drawn out from the
  heel of the hand. Her own spells disabled 15 s reach no frame field
  (`skill-disabled` is the bar's, `combat-feedback.ts:87`). Depends on F2
  (#5964) exporting `paintPalm` and `PALM_CAST`.
- **Siphon Speed's haste: an `onBody` on `siphon-speed-haste` on her.** The
  linked status (`statuses/assassin.ts:192`, `simulation.ts:5137`) is in her
  `worn` like any other (`arena-scene.ts:6529`) and has no message: the art
  draws the streak in over its own first 300 ms from `startedAt`, at her
  lower left (`hastePlace`: angle π/2 + 0.45, 4.6 u out), and fades it with
  `OnBodyEnd`. Its category is `skill-effect`, so `hexed` is false and no
  halo appears on her.
- **Assassin's Promise paid: an `ImpactArt` on `assassin.assassins-promise`
  with `energyOnly`.** The death trigger (`triggers.ts:433`) logs one
  message under the hex's id, her as source, with `energy-gain` on her
  (`effects.ts:807`) and nothing else that reaches a frame: `hits` is empty
  and `energy` is true (`combat-feedback.ts:444`), so without `energyOnly`
  the strike is dropped. With it, the art plays at her: the hook in energy
  blue at `hastePlace` flaring to spark, 300 ms. The recharge has no event
  (`effects.ts:3245`). The cast's own message (one hit, `applied`) is the
  landing above; the two are told apart by `hits` being empty.
- **Augury of Death fired: the same `ImpactArt` on
  `assassin.augury-of-death`.** `recordHealthDrop` (`status.ts:3682`) fires
  at `triggers.ts:342`: one message under the hex's id with
  `status-applied deep-wound` on the bearer, `shadow-stepped` of her to the
  bearer (`effects.ts:2889`) and `status-expired augury-of-death`
  (`triggers.ts:677`). The hit's `applied` holds `deep-wound` and not the
  hex: that is the fired case. Draw the point driven in at the scar's slot
  (`auguryStrike`): steel from the scar's leading end inward 8 u, a spark
  at the rim, 300 ms; the worn scar is ending on the same message and
  fades under it. `step` is on the frame and is not drawn (decision 3).
  The Deep Wound cue is the renderer's.
- **Scorpion Wire fired: the same `ImpactArt` on
  `assassin.scorpion-wire`.** `#fireSourceApart` (`simulation.ts:3347`,
  `triggers.ts:207`): one message with `shadow-stepped` of her to the
  bearer, `knocked-down` on the bearer (`effects.ts:2865`, `ImpactHit.knocked`
  at `combat-feedback.ts:437`) and `status-expired scorpion-wire`. The hit
  has `knocked` true and `applied` empty: the fired case. Draw `wireSnap`:
  the wire taut and lit for the first 100 ms, then snapped at its middle
  with a spark, two lit ends, 300 ms; the scar fades under it. The fall is
  the renderer's pose; `step` is not drawn. A dead or departed Assassin
  fires nothing.

### Gaps, named

1. **No renderer step cue.** `shadow-stepped` sets `stepped` and the frame's
   `step`; nothing plays unless an art draws it. Shadow Arts board I owns
   the steel step; G2's two payoffs leave `step` undrawn until then and
   adopt I's shape when it ships. Not a card from G.
2. **Her disables** (Shroud of Silence, Mark of Insecurity) are the bar's
   lock, no frame field. Accepted, as F gap 2.
3. **The recharge has no event** (Assassin's Promise, `effects.ts:3245`).
   The bar refills; the spark is keyed on `energy`. A game-core event for it
   is not wanted.
4. **The renewal is silent** (Enduring Toxin, `status.ts:5174`), and
   `renewedAt` moves only after a standstill of a second or more. The mark
   reads `moving` live. A renewal event is named, not wanted.
5. **`worn` has no source.** Four Assassins' hexes on one foe are told
   apart by nothing, and the halo is one. Accepted: slots by catalog order.
6. **No caster position on `OnBodyFrame`.** Scorpion Wire's wire cannot
   point at her; it lies along the rim. Accepted.
7. **The faster expiry is not drawn** (Mark of Insecurity): the rings are
   the renderer's and run down at their own pace on screen. The fray is the
   sign. Accepted.
8. **`paintPalm` and `PALM_CAST`** come out of `steel-crits.ts` in F2
   (#5964). G3 follows F2.

### Slice cut

Lane `area:render-4`, after F2 (#5964), three slices:

- **G1, the scar and the ten landings (8)**: `steel-hexes.ts` with
  `scarsOf`, `scarPlace`, the scar with its eleven tips as one `onBody` art
  registered on the eleven ids (worn marks for all, `moving` on Enduring
  Toxin and Shameful Fear), and the landing `ImpactArt` on the ten spell
  ids, `takes` declining Shameful Fear's pulse. Rows 0, 2 to 5 (the foe's
  side), 7, 8, 10, and the worn halves of 6, 9, 11.
- **G2, the three that fire (3)**: the Promise paid with `energyOnly`, the
  augury's strike and the wire's snap, told from the landing by the hit
  (`hits` empty; `applied` without the hex; `knocked`). Rows 6, 9, 11.
  `step` left to I, named in the code.
- **G3, the touch and her own (2)**: Shroud of Silence's `cast` and palm
  landing through F2's exports; the haste `onBody` on `siphon-speed-haste`.
  Rows 1 and 5 (her side).

## Out of scope

Any `.ts` under `apps/web/src/render`; any catalogue, status or wire change
(a renewal event, a recharge event, a source on `worn`, a caster position on
the frame); the halo; H (the stepping hexes and the signets, 9), Shadow Arts
(I, J), no attribute (K); the renderer's own pieces: the floats and their
colours, the Deep Wound and condition cues, the knockdown pose, the cast
bar and its lock, the enchantment ring and stance band; the Necromancer's
and Mesmer's hex marks.
