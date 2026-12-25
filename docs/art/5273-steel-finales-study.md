# Steel finales study: Motivation board H, the echoes, shouts, signet and skills

Part of epic #5273, the Paragon slice. Board H is the second and last
Motivation board: the four Motivation echoes (Finale of Restoration, Mending
Refrain, Purifying Finale, Energizing Finale), Signet of Synergy, the two
elite shouts ("The Power Is Yours!", "It's Just a Flesh Wound.") and the two
skills (Leader's Zeal, Inspirational Speech). It sits on board G
(`5273-steel-motivation-study.md`), whose bead and three answers it takes,
and on board E (`5273-steel-echoes-study.md`), which kept an arc for it. Row
0 is what this board adds to the Steel family language; rows 1 to 4 are the
echoes (slice 1), rows 5 to 7 the signet and the shouts (slice 2), rows 8
and 9 the skills (slice 3), then the floors, the reads apart, and the stack
with reduced motion.

![Board H](5273-steel-finales-study.png)

Built by `scripts/assets/5273-steel-finales-study.mjs` from
`scripts/assets/steel-finale-vocab.mjs`, which stacks on
`steel-motivation-vocab.mjs` (and through it E's, D's and C's) and
`steel-leadership-vocab.mjs`, and copies nothing. 1076 px wide, 1.63 MB.

## Family language

**The one idea: a word that stays for you.** Leadership's echo is a word
that stays, Motivation's chant is a word kept for you. Motivation's echo is
both, so it wears both marks. The board adds one thing and borrows the rest.

1. **The beaded arc** (worn, the four echoes): E's closed echo arc, astern
   on the spear side at r+4.8, with G's gold bead, r 1.15 u, in its middle.
   One look for four; the status icon names the echo.
2. **The payoff** (a finale fires): one of G's answers on the bearer, the
   breath, the wipe or the glint, 300 ms. The arc does not flare and the
   bead stays.
3. **The pulse** (an echo renewed): E's bright run along the arc's gold,
   300 ms, unchanged. A word's end renews only Mending Refrain. A recast
   renews any of the four, since it moves the end, and pulses too: E's rule.
4. **The bead taken** (Finale of Restoration's fifth fire): the bead runs
   from the arc to the chest, 250 ms, and the bare arc goes out behind it.
5. **The swell** (Mending Refrain, "The Power Is Yours!"): G's breathing
   bead, 1 to 1.3 and back every 2 s, for what pays while it is worn.

The two elites carry C's hairline on the bark and the plate's inner edge. No
new hex is mixed. Cost, cast length and amounts size nothing.

## Beside boards

- **Paragon G, the chants**: the bead, the cup, the breath, the glint, the
  wipe and the swell, unchanged. G's cue is the ally's own deed; H's is
  someone's word ending.
- **Paragon E, the echoes**: the arc, its place, the pulse, the one-arc
  held word. The embers and the open cut stay Leadership's.
- **Paragon F, Leadership**: the clasp and the gathering, unchanged.
- **Paragon C, the shouts**: the order, the call, the move plate and its lit
  edge, unchanged.
- **The Assassin's Remedy** (`5273-steel-crit-wards-study.md`): a cleanse of
  its own. The Flesh Wound's is G's wipe, a stroke down the body.

## The nine

Numbers at rank 12, from `packages/game-core/src/skills/catalog/paragon.ts`
and `skills/statuses/paragon.ts` on `origin/main` `9e6738b3f0`
(2026-12-25).

| row | skill                             | cost, cast, recharge | what it does                                                     | what the board draws                               |
| --- | --------------------------------- | -------------------- | ---------------------------------------------------------------- | -------------------------------------------------- |
| 1   | Finale of Restoration             | 5e, 1 s, 10 s        | an ally: +63 Health at each of the next 5 word ends; 30 s        | the call, the arc; the breath; the bead on the 5th |
| 2   | Mending Refrain                   | 10e, 1 s, 8 s        | herself: +3 Health regeneration, renewed at a word's end; 15 s   | the arc with the swell; the pulse                  |
| 3   | Purifying Finale                  | 5e, 0.25 s, 5 s      | an ally: loses 1 condition at each word's end; 30 s              | the call, the arc; the wipe                        |
| 4   | Energizing Finale                 | 10e, 1 s, 5 s        | an ally: +2 Energy at each word's end; 30 s                      | the call, the arc; the glint                       |
| 5   | Signet of Synergy                 | none, 1 s, 10 s      | another ally +88 Health, and herself while unenchanted           | the clasp; one breath or two                       |
| 6   | "The Power Is Yours!", elite      | 4 adr, none, 0 s     | everyone in earshot: +1.8 Energy regeneration; 3.6 s             | the order, the cup on one spine, the swell         |
| 7   | "It's Just a Flesh Wound.", elite | 5e, none, 2 s        | another ally: loses all conditions; if any, 25% faster for 8.2 s | the call, the wipe, the move plate                 |
| 8   | Leader's Zeal                     | 5e, none, 12 s       | herself: +3.6 Energy per nearby ally, at most 11.2               | the gathering, the glint                           |
| 9   | Inspirational Speech              | 5e, none, 10 s       | another ally: +6.6 strikes of adrenaline; she loses all of hers  | the call, with no ring                             |

A "word" is any chant or shout, whoever used it and however it ends. The
plan's count holds: eleven on G, these nine here, twenty in all. After H the
Paragon has board I left (no attribute, 4).

## Decisions on the open points

1. **Motivation's echo: the closed arc with the bead.** E reserved "the bare
   arc". Bare is not enough: Hasty Refrain standing still is already E's
   closed arc with nothing on it, so four echoes and a fifth would share one
   picture across two attributes. The bead settles it, breaks none of E's
   reserve (the crest, the cut, the embers) and is already G's word for
   Motivation. **Mending Refrain is not cut open**, though it is a rhythm on
   the singer: the cut also says "exposed", the armor E's two rhythms cost,
   and this one costs nothing. Its bead swells instead, as Song of Power's
   does, since both are regeneration.
2. **A finale's fire: the payoff alone.** "The arc never flares for anything
   else" stands. The answer is on the same body as the arc, so nothing needs
   to point from one to the other, and a flare would be a second beat for
   one event. The bead stays, as Song of Purification's does through its
   first four answers. Finale of Restoration's fifth fire is a real last
   taking, so the bead goes in; every other end is a run-out and fades full.
   A clean ally under Purifying Finale, or a full one under the other two,
   shows nothing, because nothing was given.
3. **The clasp that heals two.** Two breaths in the same 300 ms, one on each
   healed body, neither first: the message is one, and a delay would say
   the second was caused by the first. Enchanted, she gets no heal and the
   same art plays with one body. No mark says what she missed.
4. **The two elite shouts.** "The Power Is Yours!" is C's order and G's cup
   on a shout's one spine, with the hairline and the swell: Energy
   regeneration already has a mark, Song of Power's, and a second one would
   be a second word for one thing. "It's Just a Flesh Wound." is C's call,
   one wipe however many conditions go, and C's move plate for the speed,
   its edge lit while the ally moves. It wears the chevron and not the cup,
   for the plate says what is worn, and that is speed. A clean ally gets the
   ring, the call and the chevron, for the shout did name it, but no wipe
   and no plate: it lost nothing and wears no status.
5. **Her two with no status.** Leader's Zeal is F's gathering, then the
   glint: Leader's Comfort's rule with Energy for Health. Always six strokes,
   for the count is not on the event. With no ally near there is no gain and
   nothing plays. Inspirational Speech is C's call with no ring: she speaks,
   to one ally, and it is not a shout. Nothing is drawn on the ally, since
   no client is told anything reached it.
6. **One arc a body**, the first worn id sorted over E's six and H's four;
   E's owner rule spans both. An answer belongs to its message and plays
   whichever arc shows. Only the bead needs the arc, so a Finale of
   Restoration that did not own it ends with its last breath and no bead.
7. **Floors, load and reduced motion** hold with nothing new.

## Reads apart

- **H's arc from E's** (row 11, panels 1 and 2): at 1 px/unit all are one
  steel sliver astern, and H's has a light in its middle. E's embers are at
  the tips and orange. The four of H from each other: the icon, and Mending
  Refrain's swell close up.
- **The arc from the plate**: astern against past the front. A body with
  both has two beads in two places, which is right: two things are kept.
- **The cup sung and shouted** (row 11, panel 3): two spines, one spine.
  Close up only. The Flesh Wound plate from Make Haste!'s: the hairline,
  then the icon.
- **The breath of a finale from the breath of a chant**: the same, on
  purpose. The gift is the same; only the cue differs, and the bead tells
  that (it goes in for a chant, it stays for a finale).
- **The pulse from the swell**: a run along the arc for 300 ms, against a
  bead breathing in place for as long as it is worn.
- **A speech from a shout** (row 9, panel 4): no ring.
- **Leader's Zeal from Leader's Comfort**: the blue star at the end, and no
  green number.

## The stack

- **Three finales on one body** (row 12, panel 1): one arc, Energizing
  Finale's, and three answers on one word's end. The breath is at the shield
  side, the wipe down the body, the glint at the hand. A second Paragon's
  copy replaces the first, so three is the most H's four can bring to a
  word's end. E's Blazing Finale can fire on the same end, but its embers
  land on foes.
- **The worst tick** (row 12, panel 2): "The Power Is Yours!" runs out on
  eight allies who wear three finales each, 24 answers at once. All are on
  the bodies, with no ring, bark or chevron among them, and gone in 300 ms.
  With no recharge the shout can bring that on every few seconds, but the
  24 casts under it take several Paragons.
- **A finale's fire that is itself the end of a cup** (an ally answers an
  aria under Finale of Restoration): two breaths on one body in one place.
  They lie on each other and read as one; the floats show two.
- **Eight facings** (row 12, panel 3): the arc slides off the top as E's
  does. The bead reaches r+6.3, under the bar line at r+8.

## Floors

Row 10. The arc and the bead both carry iron, so they hold on heavenly
ground and on wet sand, the floor nearest the gold in hue. Only the bead's
short tail is bare gold, and it runs over the body. In the hall the iron is
lost and the steel and gold are enough.

## Reduced motion

Row 12, panel 4. The held word stands at full size, the bark is held. The
pulse is the arc's whole gold line lit for 300 ms, E's rule. The breath, the
wipe, the glint and the gathering stand still at one frame. No bead swells,
and a bead taken is the plain end of an arc.

## For the renderer

Checked against `origin/main` `9e6738b3f0` on 2026-12-25, with 1E2 merged.
F's and G's slices are not, so `clasp`, `gathering`, `cup`, the gold-lined
breath and the wipe are named here as those slices will leave them. Paths
are under `apps/web/src/render` and `packages/game-core/src` (`match/`,
`skills/`).

- **The echoes' cast** is `heldWord(1, false)` (`steel-chants.ts`), as E's.
- **Their landing** is `commandCall(status)` (`steel-commands.ts:101`): the
  bark at the ally on the cast alone. Mending Refrain has no `impact`, as
  E's two self echoes.
- **The arc** is `onBody` through `echoArc` (`steel-echoes.ts:192`).
  `ECHOES` (`:69`) is read in order, so H's four ids go in at their sorted
  places, with one new `EchoKind`, `bead`. `mending-refrain` swells it on
  the frame's clock, and is the only one in `RENEWED_BY`
  (`status-renewals.ts:13`), a word's end. `renewedAt`
  (`skill-signatures.ts:607`) is set for all four when a recast moves
  `endsAt` by 1 s or more (`status-renewals.ts:43`), and `echoArc` pulses
  on it for every kind. That is wanted: no gate by kind.
- **A fire** comes from `triggers.ts` case `"ended"` (`:310-322`): every
  echo on the bearer fires when a chant or shout ends on a living body, by
  any end. `#logFired` (`simulation.ts:7081`) logs one message a finale:
  source the Paragon, `skillId` the finale, the bearer its one body. The art
  must decline a message with neither the cast nor its payoff through
  `takes`, as `callAndEmbers` does in `steel-echoes.ts`.
- **The fifth fire** of Finale of Restoration has its `status-expired` in
  the same message (`spendTrigger`, `triggers.ts:678-679`), so `spentBy` is
  the finale's own id. The bead taken is the arc's `end` in that case, when
  the finale owned the arc; otherwise the fade.

| skill                      | drawn on                          | the art needs                                                         |
| -------------------------- | --------------------------------- | --------------------------------------------------------------------- |
| Finale of Restoration      | the cast; `hit.healed`            | a lone `status-expired` (full Health) declined; `onBody` has the bead |
| Mending Refrain            | `onBody` only                     | `renewedAt`                                                           |
| Purifying Finale           | the cast; `hit.removed`           | `removalHits`                                                         |
| Energizing Finale          | the cast; the bearer's Energy     | `energyGainHits` for an ally, `energyOnly` when she wears it herself  |
| Signet of Synergy          | each hit with `healed`            | the breath per hit                                                    |
| "The Power Is Yours!"      | `shoutedFrom`; `onBody`           | the order's elite bark; `RALLY` with `cup`, one spine, the swell      |
| "It's Just a Flesh Wound." | the call; `hit.removed`; `onBody` | `removalHits`, `emptyTarget`; an elite call                           |
| Leader's Zeal              | `frame.energy`                    | `takes` on `energy`; `casterBounds` over the gathering and the hand   |
| Inspirational Speech       | `skill-used` alone                | `commandCall()`, which has `emptyTarget`                              |

- **The breath per hit.** `BREATH` (`steel-signets.ts:1005`) paints only the
  first healed hit (`frame.hits.find`). Signet of Synergy heals two in one
  message, so its breath loops over the hits.
- **Energy on another body** makes a hit only with `energyGainHits`
  (`combat-feedback.ts:510`). When she put Energizing Finale on herself, the
  source and the bearer are one, the gain is `frame.energy` and there is no
  hit: it needs `energyOnly` as well.
- **Leader's Zeal** needs neither: its `skill-used` names her, so the scene
  plays the art at the caster (`playsAtCaster`, `combat-feedback.ts:244`).
- **The elite call.** `commandCall` has no elite variant yet. The bark takes
  the hairline as C's Incoming! does; one flag, no second art.
- **The clean ally.** `if target-has condition` (`effects.ts`) leaves
  `skill-used` alone on the wire. The call has `emptyTarget`, so it still
  turns to the ally, and `skill-used` names the ally, so `shoutMarksFor`
  (`shout-marks.ts:60`) gives it its chevron.
- **Ring and chevrons** are the renderer's own, for `shout` and `chant`
  only (`shout-marks.ts:72`). An echo and a speech get neither with nothing
  to switch off.
- **The plates' owner**: `RALLY` (`steel-shouts.ts:106`) gains
  `its-just-a-flesh-wound` and `the-power-is-yours` at their sorted places.
- **Nothing gained, nothing sent**: a heal at full Health, a gain at full
  Energy (`gainEnergy`, `effects.ts:789`) and a cleanse on a clean body make
  an empty entry, which the wire drops (`game-session/src/wire.ts:493`).

No wire, game-core or frame field is added.

### Gaps, named

None is filled here. The first three would be game-core cards.

- **Adrenaline gained** is dropped before the wire (`wire.ts:482-484`), so
  Inspirational Speech has no landing.
- **Leader's Zeal's ally count** is not on its `energy-gain`.
- **A refrain's renewal** has no event. The snapshot's `renewedAt` carries
  it, E's Gap 2, and that is enough.
- **Regeneration** is in the tick with no event, for Health and Energy
  alike. The swell says it runs, not how much.
- **Finale of Restoration's fires left** are not in the snapshot, so the arc
  cannot count them.

### Slice cut

Three slices, lane `area:render-5`, after 1G3 (#5976) and Leadership F
(#5934), one after the other:

- **1H1, the echoes (4)**, rows 1 to 4. The bead in `echoArc`, the swell,
  the pulse on a recast for all four (tested on a finale), the bead taken, the fires' `takes`, Energy on another body.
- **1H2, the signet and the shouts (3)**, rows 5 to 7. The breath per hit,
  the elite call, the cup on one spine, the move plate.
- **1H3, the skills (2)**, rows 8 and 9. The gathering with the glint, the
  call with no ring. Small enough to fold into 1H2.

An id joins `ECHOES` or `RALLY` only in the slice that gives it a look.

## Open points

1. **The bead on the arc at game zoom** is about 2 px on a 5 px arc. If it
   is lost in the browser, grow it to 1.4 u together with G's, not alone.
2. **Two swells on one body** (her arc and her plate) run on one clock and
   breathe together. If that reads as one large mark, offset the arc's by
   half a period.
3. **The gathering and the glint** are one after the other in 300 ms. If the
   glint is missed, start it at the gathering's half and let them overlap.

## Out of scope

Any `.ts` under `apps/web/src/render`; G's eleven chants; Leadership's
crest, cut and embers; board I (no attribute); the status icons; the
renderer's haste cue; catalogue, status or wire changes. Player docs: none,
an art study.
