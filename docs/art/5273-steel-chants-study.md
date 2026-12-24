# Steel chants study: Command board D, the anthems and the refrain

Study for #5273's Paragon slice, board D (#5916): the five Command anthems
and Bladeturn Refrain. It is the fourth Paragon board and the last Command
one, and the first with a cast: the Paragon's sung word. It stacks on board
C (`5273-steel-commands-study.md`), whose spined bark, plate, place, break
and calls it takes unchanged, and through C on Warrior L and Paragon A. It
is a study: a doc, a board and the script that regenerates both; nothing
here is in the game yet.

- Board: `5273-steel-chants-study.png` (1076 x 3586, 1467 KB), drawn by
  `scripts/assets/5273-steel-chants-study.mjs` at 2 px/unit (bodies 28 px),
  with close-ups at 2.6x and game-zoom panels at 1 px/unit.
- Kit: `scripts/assets/steel-chant-vocab.mjs`, stacked on C's
  `steel-command-vocab.mjs` and L's `steel-shout-vocab.mjs`. It redraws
  nothing of either.
- Skills: `packages/game-core/src/skills/catalog/paragon.ts` and
  `skills/statuses/paragon.ts`, line numbers from `origin/main`
  `e3f7f1aa6d` (2026-12-24), numbers at rank 12.

## Family language

**The one idea: what is sung doubles.** A shout is one bark and one spine;
a chant is two barks, and its plate wears two spines. C never doubles
either, and the doubling means one thing on every Paragon board: this word
was sung, not shouted.

1. **The doubled bark** (the land): two of C's spined barks on the
   renderer's ring, one behind the other along the word's direction, 12 u
   apart (0.3 of the ring's age), both leaving with the ring, 300 ms. Along
   the facing for the five anthems; turned to the one ally named for
   Bladeturn Refrain, the sung call.
2. **The held word** (the cast): the near bark forms at the chanter's own
   rim toward the facing as the cast begins and grows from a sliver to C's
   full 0.42 rad over it, its spine with it. At the release it is the near
   bark of the pair. Stopped, it fades over 250 ms, as E's readied spark.
3. **The sung plate** (an anthem worn): L's plate at L's place with the
   **twin spine**, two 0.6 u gold lines at ±0.9 u of the plate's middle
   where C runs one, and nothing cut over them. C's plates all carry a
   shape; the sung one carries none, and the status icon names the anthem.
   One plate per body across the Warrior's shouts, the Paragon's shouts and
   its anthems: the first worn id, sorted, L's rule.
4. **The spend**: the bearer's next attack skill ends the anthem, and the
   plate breaks as L's, 250 ms, the twin spine snapped with it, when the
   ended anthem owned the plate. The rider on the foe is the existing
   look: the Weakness and Crippled cues, the renderer's interrupt, the
   float.
5. **The turned edge** (Bladeturn Refrain worn): ground art in front of the
   feet, an 11 u iron-outlined steel bar lying across the facing at r+3.5,
   its leading third bent away from the body, the twin spine along the
   straight part. A blow against it draws nothing of ours. The renewal
   lights its outer edge spark-white for 250 ms.

The two elites, Crippling Anthem and Anthem of Guidance, add Paragon A's
hairline along both barks and the plate's inner edge, as Incoming!'s. No new
hex is mixed. Cost, cast, length and amounts size nothing.

## Beside boards

- **Warrior L, the shouts** and **Paragon C, the commands**: the plate, its
  place, the break and the bark are theirs. D adds a second spine and a
  second bark, never a second place: L found that with its five keep-outs
  the rim has no other continuous place (L § Decisions, the place search),
  so a second plate would jump as the body turns. The anthem takes the one
  plate.
- **Warrior J, the blocks**: J's guard nubs sit in the stance band at the
  flanks and the bottom, round the body, and flare white-gold with
  splinters on a block. The turned edge lies on the ground in front of the
  feet, one bar with a bend, and never flares on a hit: the armour is a
  state, not a block.
- **Ranger O, the bonds**: the gift is a tawny collar at the pet's neck
  with a pendant per call, and nothing pulses. The edge is steel on the
  ground and pulses once per renewal.
- **Ranger E, the preparations**: the one Steel board with a `cast` hook.
  D's held word stacks on its pattern (grow with the cast, gone when
  stopped, held under reduced motion) and not on its spark: a Paragon has
  no bow hand to ready, and the word belongs at the rim where the bark will
  ride.
- **The renderer's ring and chevrons** (`shout-marks.ts`): they fire for
  shouts and chants and stay under the signature, as C decided. They skip
  echoes, so Bladeturn Refrain has neither; its pair rides alone.

## The six

All `paragon.command`, `range: RANGE_SPELL`. The five chants are
`target: "self"` with `area { radius: AREA_EARSHOT, affects: allies,
includesCaster: true }`; the refrain is `single-ally-not-spirit`.

| skill (catalog line)                | cost / cast / recharge | worn (status line)                                                 | the land                                    | the spend or the renewal                                        |
| ----------------------------------- | ---------------------- | ------------------------------------------------------------------ | ------------------------------------------- | --------------------------------------------------------------- |
| Anthem of Weariness (`:1064`)       | 5e / 1 s / 10 s        | `anthem-of-weariness` (`:239`), 8 s; next attack skill +Weakness   | the held word, the doubled bark, the plate  | the break; the Weakness cue is the renderer's                   |
| Crippling Anthem (`:1093`), elite   | 3 adr / 1 s / 0 s      | `crippling-anthem` (`:246`), 10 s; next attack skill +Crippled     | as above, with the hairline                 | the break; the Crippled cue is the renderer's                   |
| Anthem of Disruption (`:1122`)      | 10e / 2 s / 15 s       | `anthem-of-disruption` (`:253`), 8 s; next attack skill interrupts | the held word grows over 2 s; then as above | the break; the stopped cast bar and the word are the renderer's |
| Anthem of Guidance (`:1188`), elite | 2 adr / 1 s / 0 s      | `anthem-of-guidance` (`:278`), 10 s; next attack skill unblockable | as above, with the hairline                 | the break; the hit that lands is the tell, no flare             |
| Anthem of Envy (`:1244`)            | 6 adr / 1 s / 6 s      | `anthem-of-envy` (`:317`), 10 s; next attack skill +18 above 50 %  | as above                                    | the break; the +18 is inside the float                          |
| Bladeturn Refrain (`:732`), echo    | 5e / 1 s / 8 s         | `bladeturn-refrain` (`:424`), 20 s; +34 armour vs slashing         | the held word, then the sung call, no ring  | the pulse on `renewedAt`; a slashing blow draws nothing of ours |

Rows 1 to 5 draw the anthems, row 6 the refrain, each in four beats: the
cast and the land, worn, the spend, the end or the case left.

## Decisions on the open points

1. **The doubled mark: a near-and-far pair, not one wide shape.** Two of
   C's barks 12 u apart along the word, each with its own spine. One wide
   bark with a double spine would be C's bark with a stripe at game zoom;
   two short arcs read as two at 1 px/u (row 8, panel 1). On the plate the
   doubling is the twin spine alone, with no shape over it: the board's
   first draft kept C's sawtooth, and under it one spine and two were the
   same gold blob at 2.6x. Bare, the two lines read (row 0, panel 2; row 8,
   panel 2). The pair sits on the renderer's ring as C's bark does and
   leaves with it.
2. **The cast: the held word.** The near bark grows at the chanter's rim
   over the cast. It says "a sung word is coming" to both sides for the 1 s
   (2 s for Disruption) the cast bar shows, and at the release it is
   already in place. Not the spear raised: the spear is A's and says a
   throw. Not nothing: a 2 s cast with nothing of ours would be the only
   Command skill a foe cannot see begin. Stopped, it fades, as E's spark;
   nothing lands, so nothing else is drawn (row 3, panel 4).
3. **The worn anthem takes the plate, with the twin spine.** `RALLY` and
   `plateOwner` grow by the five anthem ids and the order stays "first id,
   sorted" (`plateOwner` in `steel-chant-vocab.mjs`). A second place was
   ruled out by L's own finding (§ Beside boards). On a body wearing a shout
   and an anthem the plate is whichever sorts first: the four `anthem-of-*`
   ids own it over every shout, Crippling Anthem yields to "Charge!",
   Brace Yourself! and Can't Touch This! (row 2, panel 2; row 4, panel 2).
   The five anthems read apart from each other by nothing of ours: the
   rider belongs to the attack, and the icon names the word.
4. **The spend is drawn: the break.** The anthem leaves on the bearer's
   next attack skill through the same path a spent stance takes, so the
   client already has `spentBy` for it (§ For the renderer, gap 1). The
   plate breaks as L's with the twin spine snapped, only when the ended
   anthem owned the plate, C's rule: Go for the Eyes! ending on the same
   swing under an anthem's plate plays no second break (row 2, panel 3),
   and a plain swing that ends Go for the Eyes! under Guidance breaks
   nothing (row 4, panel 4). The rider is left to the existing looks.
5. **The refrain: the sung call, the turned edge, the pulse.** The cast is
   the held word, then the doubled bark turned to the ally named: an echo
   is sung, so it doubles, and it is directed, so it turns, C's call. No
   ring and no chevron, since `shout-marks.ts` skips echoes; D does not ask
   for them. The worn look is a steel edge turned aside on the ground in
   front of the feet, a bar with a bend, the twin spine along it (row 6).
   The renewal sends no event (gap 2); the client's `renewedAt` is the
   existing snapshot read, and the pulse plays on it: the bar's outer edge
   lit spark-white, 250 ms, no displacement. Against C's plate on the same
   body: the plate is on the rim, the edge on the ground, and the two stack
   with no contact (row 6, panel 4; row 9, panel 1).
6. **Reads apart**: below.
7. **Floors**: below.

## Reads apart

- **Against C's shouts** (row 8, panels 1 and 2): by count. Two barks
  against one read at 1 px/u, 12 u apart on a 28 u body. On the plate the
  twin spine is 2.4 u of gold with a steel gap against C's 1.1 u line; at
  2.6x two lines against one under a shape, at game zoom a warmer fleck
  against a warm one. There, as C said of its own spine, the icon names
  the word.
- **Against Warrior J's guards** (row 8, panel 3): place and shape. J's
  nubs ring the body in the stance band at the flanks and the bottom; the
  turned edge is one bar on the ground in front of the feet, with a bend
  and gold along it. A block stance and the refrain on one body keep both.
- **Against Ranger O's bonds**: a collar at the neck against a bar at the
  feet; tawny against steel and gold.
- **Against the Monk's light** (row 8, panel 4): a hard gold line inside
  iron-edged steel against soft light poured from above with no edge. A
  Paragon's gold is a line; a Monk's is a glow.
- **Against Warrior L's plate**: the spine, as C; and now the count.
- **Reserved for the later boards.** The doubled bark and the twin spine
  mean "sung" on every Paragon board: Leadership's chants and echoes (E)
  and Motivation's chants (G) and echoes (H) take them unchanged. What D
  reserves for them is the shape over the sung plate and the place of
  the echo's mark: D's sung plate is bare and D's one echo lies in front
  of the feet. E and G may cut a shape over the twin spine where their
  words differ by deed (Leadership's Energy words, Motivation's Health
  words), and the other echoes take the ground in front of the feet as
  their place, each with its own mark, as the refrain's is the turned
  edge. D draws none of that.

## The stack

- **Four words of two professions on one body** (row 9, panel 1): one
  plate, Guidance's by id, sung; the turned edge on the ground under it;
  the Warrior's stitches at their place. Two marks for four words.
- **Crippling Anthem every 4 s over a team of eight** (row 9, panel 2): the
  eight plates are worn already and are reapplied in place, so each cast
  adds the ring, the two barks and eight chevrons, 1 s each, which
  `addShoutMarks` refreshes and `MAX_SHOUT_MARKS` (64) caps. No break, no
  fade: nothing ended (row 2, panel 4).
- **Two chanters and a Warrior at once** (row 9, panel 3): three rings;
  two barks, one, two; each at its own voice; one plate a body.
- **Three anthems on one body** (row 5, panel 2): one plate, Disruption's.
  All three end on the same attack skill: one break.

## Floors

Row 7 puts the kit on four shipped floors. The twin spine never meets the
floor: it lies inside steel outlined in iron, as C's. The turned edge is
iron-outlined on the ground.

- **Heavenly ground** (`#e8dfc8`): the risk, gold on cream, held by the
  steel either side.
- **Wet sand** (`#878472`): the barks read by their outline, the spines by
  hue, the edge by its iron.
- **Training Ground grass** (`#353926`): the two barks are the brightest
  things on the ground; the edge is a steel tick in front of the feet.
- **The hall** (`#3a3834`): steel and gold both read at once.

## Reduced motion

As C (row 9, panel 4). The plate and the edge are still already. The held
word is full-size from the first frame. The two barks are held at half
earshot on the renderer's still ring for 0.5 s. A break is the plain fade,
no slide. The pulse is one frame.

## For the renderer

Checked against `origin/main` `e3f7f1aa6d` on 2026-12-24.

- **What the cast sends.** One `CombatMessage` with `cause: "skill"`, the
  chant's `skillId`, `casterSessionId`, the earshot `area` and a
  `status-applied` per hearer, the chanter included. Each hearer is a hit;
  the impact paints the pair once, at `shoutedFrom`, never per hit. The
  refrain's message has one hit, the ally named, and no `area`.
- **The cast hook.** The five anthems and the refrain are the first Command
  skills with a `cast: CastArt`, E's hook. The held word paints in
  `paintGround` at `frame.feet`, r+2 along `frame.facing`, its span from
  `beat.progress`; `released` hands over to the impact; `stopped` fades
  over 250 ms; `reducedMotion` holds it full. Nothing in `paintAir`.
- **The doubled bark.** C's `commandBark` painted twice, the second at the
  ring's age +0.3; both take the elite hairline. For the refrain it is C's
  call (turned to the hit) and plays on its own 300 ms clock, since
  `shoutMarksFor` returns nothing for an echo.
- **The plate** is `onBody`, keyed on `worn`. L's `RALLY` map and
  `rallyOwner` grow by the five anthem ids (`ANTHEM` in the kit), so a body
  under a shout and an anthem wears one plate. The anthem's look is C's
  `command` with a twin `Spine` and no glyph: the `Spine` type grows a
  second line or the look takes two.
- **The break** plays on `spentBy` from the `status-expired` in the ally's
  attack-skill message (`guard-beats.ts`, `SpentEnds.add`), as a stance's,
  and only when the ended anthem owned the plate in the look's last worn
  frame.
- **The turned edge** is `onBody` ground art, keyed on
  `worn` holding `bladeturn-refrain`, at `at` + r+3.5 along `facing`. The
  pulse plays over 250 ms from `renewedAt`. The fade on run-out or a strip.
- **No new field anywhere.** No wire, protocol, game-core or server change.
  No render-only field either: `spentBy`, `renewedAt`, `facing`, `feet`
  and `beat.progress` are all on today's frames.

### Gaps, named

- **Gap 1, the spend: filled by today's wire.** `useNextAttackSkill`
  (`weapon-attack.ts:1327`, called at `:1785` and `simulation.ts:8984`)
  pushes `{ kind: "status-expired", targetId, statusId }` into the ally's
  own attack-skill message, for Weariness, Crippling, Disruption and Envy.
  Guidance's `nextSkillRule` goes through `#useNextSkillRules`, which logs
  the same event in a message of its own under the chant's `skillId`. The
  client's `SpentEnds` records every `status-expired` in a skill or weapon
  message as `spentBy` that message's `skillId`, for 0.5 s. So the break
  keys on `spentBy !== null` and never on which skill it names: for four
  anthems it is the ally's attack, for Guidance the chant. No client timing
  heuristic, no new field.
- **Gap 2, the renewal: no event, and no gap.** `renewsOn:
["chant-or-shout-ends"]` resets `remainingSeconds` in `status.ts`
  (`#renew`) from `triggers.ts` when a chant or shout status ends on the
  bearer, and emits nothing. The client already derives `renewedAt` from
  the snapshot (`status-renewals.ts`, `RENEWED_BY` 1 s: `endsAt` jumping
  forward by a second or more), and other worn looks pulse on it. The
  refrain's pulse uses that and asks for nothing.
- **Cut**: the +34 and the +18 (inside the float), unblockable (the hit is
  the tell), the 50 % test and "cannot be blocked" (the server's), the
  interrupt (the renderer's), adrenaline (nothing drawn).

### Slice cut

Two slices, lane `area:render-5`, after 1C3 (#5892), one after the other:

- **D1, the five anthems**, rows 1 to 5 and the kit: the held word (the
  `cast` hook on Command), the doubled bark, the sung plate with the twin
  spine, `RALLY` grown by five, the break on `spentBy`.
- **D2, the refrain**, row 6: the sung call without a ring, the turned
  edge, the pulse on `renewedAt`. Small, and kept apart so D1 lands first;
  it may be folded into D1 if the lane is free.

## Open points

- **Whether `Spine` grows or the look takes two spines** is the
  developer's: either draws the same plate.
- **`shout-marks.ts` and echoes**: D leaves the refrain without a ring and
  says why. If a later echo board wants one, that is a renderer question
  for that board, not this one.

## Out of scope

Any `.ts` under `apps/web/src/render`; Leadership (E, F) and Motivation (G,
H), including every other echo; catalogue or status changes; any wire
field.
