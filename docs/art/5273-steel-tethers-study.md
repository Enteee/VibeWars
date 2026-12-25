# Steel tethers study: no attribute, board K, the steps that return, the strips and the two signets

Part of epic #5273, the Assassin slice: the eleventh and last Assassin board
(`5273-steel-daggers-study.md` § The Assassin board plan). It settles the
twelve Assassin skills with no attribute: seven that step (Aura of
Displacement, Shadow Meld, Recall, Spirit Walk, Swap, Shadow Walk, Wastrel's
Collapse), two strips (Lift Enchantment, Assault Enchantments), one hex (Mark
of Instability) and two signets (Twilight, Malice). None moves out. Built by
`scripts/assets/5273-steel-tethers-study.mjs` on
`scripts/assets/steel-tether-vocab.mjs`, which stacks on J's vocabulary and
copies nothing; J's vocabulary now exports its tie.

![Board K](5273-steel-tethers-study.png)

## Checked first

Against `origin/main` `e7c0ebe614` (2026-12-25).

- **A tether's end says nothing on the wire but the step.** Let go
  (`endUpkeep`, `simulation.ts:3941`), out of range, anchor gone and over the
  cap all call `statuses.remove`: no event. A foe's strip is `status-removed`
  in the foe's message. Only Shadow Walk, which is timed, has a
  `status-expired`. Out of Energy sends `upkeep-lost` (`simulation.ts:5052`)
  in a message with no skill id, so no signature can take it.
- **The return is its own message** under the tether's skill id, with no
  `skill-used` and no hit: `shadow-stepped-back` (`simulation.ts:10534`) for
  Aura of Displacement, Shadow Meld and Shadow Walk. **Recall's is a plain
  `shadow-stepped`** with `toId` the ally, plus the disables (`:10577`); not
  sent if either of the two is dead.
- **No strike plays without a hit** unless `playsAtCaster`
  (`combat-feedback.ts:246`) allows it. H1 (#6008) lets a strike that only
  steps its caster play; Recall's return needs that same rule.
- **`shadow-swapped` is not read by the renderer**; `combat-feedback.ts:460`
  sets `stepped` on `shadow-stepped` only. `#swap` (`simulation.ts:10388`) puts
  each body exactly where the other stood, facing each other. So `step.from` is
  where the creature now stands: no lookup is needed. A creature dead by then: no
  swap, no `step`.
- **A recast** of Aura or Meld drops the old return and takes the new point;
  Shadow Walk keeps the old one (`status.ts:3889-3897`). Neither returns her.
- **Strips** send `status-removed` only, so the art needs `removalHits`
  (`combat-feedback.ts`); the hit then has `removedEnchantments`. Signet of
  Malice's are on her: `casterRemoved`, with `casterRemovedOnly` to play.
- **Mark of Instability's knockdown** is a trigger under
  `assassin.mark-of-instability`; the cast's hit is `marked`, the trigger's
  `knocked`.
- **A maintained enchantment has no start and no end time** on the wire
  (`wire.ts:176`), so `startedAt` is `null` for Aura, Meld and Recall: their
  mark is whole at once and cannot draw out.

## Family language

Row 0.

- **The split shade.** J's lens at J's place, parted along its length: each
  half 9.4 u long and 2.6 wide, 1.6 u between them, slipped 1.3 u each way,
  steel on both seams. Aura and Meld add the elite hairline; Recall's outer
  half is an outline. Shadow Walk wears J's tie on the band.
- **The step each way.** H's cut and shells, twice, along one line.
- **The slice.** Square pieces of the brass ring, steel on both ends, flung
  3 u outward. Turned on herself they are charcoal parings.
- **The fault.** A disc of shadow to r+7, broken across, the halves shoved
  past each other, steel on the jagged edge.

Palette: H's charcoal, motion-grey rim and steel edge; the ring's own brass on
its pieces; the elite hairline on Aura, Meld and Assault.

## Beside boards

- **H**: the step, the band, the brand, and the rule that no payoff lands
  nothing.
- **I**: the kinds of step. K adds no kind: these land beside a foe, an ally, a
  spirit, or where she was.
- **J**: the shade, its places and its limit of three; the tie.
- **G**: the cut and its slots. The fault takes the nineteenth, so none moves.
- **F**: the ghost of the dual, under Assault.
- **Holy's bonds** draw a thread between two bodies. A tether draws none.

## The twelve

`packages/game-core/src/skills/catalog/assassin.ts` (line) and
`skills/statuses/assassin.ts`.

| Row | Skill                               | Type, numbers                                                                                  | What K draws                                             | Its end                              |
| --- | ----------------------------------- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ------------------------------------ |
| 1   | Aura of Displacement (elite, :2350) | enchantment, maintained, 5e, 0.25 s, 20 s; steps to a foe                                      | the step; the split shade, hairline                      | the step back; the mark fades        |
| 2   | Shadow Meld (elite, :2373)          | enchantment, maintained, 5e, 0.25 s, 10 s; steps to an ally                                    | the same                                                 | the same                             |
| 3   | Recall (:2499)                      | enchantment, maintained, 10e, 1 s, 10 s; at its end she steps to the ally, skills disabled 3 s | half a shade, half an outline                            | the step to the ally; the mark fades |
| 4   | Spirit Walk (:2519)                 | spell, 5e, 0.25 s, 8 s; steps to an allied spirit                                              | the step                                                 | none                                 |
| 5   | Swap (:2540)                        | spell, 5e, 0.25 s, 10 s; trades places with an allied minion or spirit                         | the step each way                                        | none                                 |
| 6   | Shadow Walk (:2587)                 | stance, 5e, 30 s; 15 s; steps to a foe                                                         | the step; the tie on the band                            | the step back; the tie fades         |
| 7   | Wastrel's Collapse (elite, :2780)   | skill, 5e, 0.25 s, 20 s; steps to a foe, knocked down if not using a skill                     | the step, and the fault if knocked down                  | none                                 |
| 8   | Lift Enchantment (:2097)            | touch, 5e, 0.25 s, 10 s; a knocked-down foe loses one enchantment                              | one piece of the ring                                    | none                                 |
| 9   | Assault Enchantments (elite, :2875) | skill, 5e, 0.25 s, 8 s; after a dual, all enchantments                                         | four quarters, two crossed cuts, the hairline, F's ghost | none                                 |
| 10  | Mark of Instability (:2726)         | hex, 10e, 0.25 s, 20 s; 20 s, her next dual to hit knocks down                                 | G's cut with the fault in small                          | the fault opens; else fades          |
| 11  | Signet of Twilight (:2938)          | signet, 1 s, 20 s; one enchantment for each hex                                                | the band; a piece for each, four at most, and the brand  | none                                 |
| 12  | Signet of Malice (:2962)            | signet, 0.25 s, 5 s; she loses a condition for each on the foe                                 | the band; a paring for each, four at most, on her        | none                                 |

## Decisions on the open points

1. **The tether is a shade cut in two.** J's shade, up her left side, split
   lengthwise with steel on the seam: H's cut shadow in small. Aura and Meld
   wear the same mark with the elite hairline: they differ in who stood at the
   landing, which is over. Recall is half a shade, the other half only an
   outline: that half is with the ally, whom no field names. Tethers take the
   first place, before `SHADOW_WAYS`; still three at most. Shadow Walk is a
   stance: J's tie on the band, no stride, since it gives no speed.
2. **Every end is the same**: the mark fades, 300 ms, and the step home is the
   beat. The frame cannot tell a let-go from a lapse, and what a foe needs to
   see is that she left. No beat of its own for `upkeep-lost`, no hook.
   A recast does not draw the mark in again.
3. **Swap is H's step twice**, one each way: a cut under each, shells on each.
   Both come from `step` alone. The creature's own body stays its family's.
4. **Spirit Walk lands like any step.** The spirit beside her says the rest.
5. **Steel's strip is the brass ring cut out.** The renderer's ring at
   r+3.25 loses one arc per enchantment, sliced square, steel on both cut ends,
   flung outward: one for Lift, one per loss for Twilight (four shown at
   most), four quarters under two crossed cuts and the hairline for Assault,
   over F's ghost of the dual. Dark tears the ring in smoke, Arcane shatters it
   as glass: this one is cut. Malice cuts charcoal parings off her own rim,
   one per condition, four at most. Both signets cast with H's band; Twilight
   lands H's brand, Malice lands nothing on the foe. No payoff, nothing lands.
6. **The fault, for both knockdowns.** Ground art: the foe's shadow broken
   across under their feet, the halves shoved past each other along the seam,
   steel on it, out to r+7. Mark of Instability wears it in small as its scar's
   tip (the cut's two halves out of line) and it opens at the dual's hit;
   Wastrel's opens it on arrival. A foe who was casting: the step alone.
7. **For the renderer**, two changes: `shadow-swapped` sets `stepped`, in K1;
   `shadow-stepped-back` does already, from H1. The fault ships in K1, where
   Wastrel's needs it, and K3 reuses it.

## Reads apart

Row 13.

- **Four strips**: Steel's square pieces fly, the Necromancer's ring tears in
  two in smoke, the Mesmer's cracks into violet shards. Lift and Twilight
  differ from Assault by the cross.
- **Nine shades**: only a tether is split along its length. Bare Shroud is the
  nearest to Recall and has no outline beside it.
- **Aura and Meld** look the same, on purpose (decision 1).
- **Shadow Walk and Shadow of Haste**: the same tie; only Haste has spurs.
- **The scars**: the broken disc is the only tip in two pieces.
- **The two knockdowns**: the same fault. Wastrel's has the step beside it,
  Mark of Instability the dual.
- **The return and a step to an ally** are the same step. The mark that was on
  her a moment before tells them apart.

## The stack

Row 14. Her fullest rim: two tethers and one of J's shades, the band with the
tie, three of E's hones. A fourth shade goes undrawn, two with Siphon Speed.
Facing up and right, Shadow Walk's tie lies half over the first shade; both
seams still show. The foe's: four scars, four pieces, the brand, and the fault
under all of it. The fault takes the last slot, so under four other scars it is
not drawn, and the knockdown still opens it.

**The load.** Three Assassins letting go of Shadow Meld within a second make
three cuts and three pairs of shells, 250 ms each, with no line across the
field. Six in an 8v8 are twice that.

**The bar line (#5883).** The shells stay under r+8, H's measure. The quarters'
bright ends reach r+9.3 for 300 ms and the tie r+14 when she faces down; the
bar is painted over both, as over J's.

## Floors

Row 15. Heavenly ground and wet sand: the charcoal is at its strongest and the
gap between the halves carries the mark; the quarters' dark edge holds their
brass off the sand. Training Ground: the grey rim draws everything. The hall,
the darkest: the fault is read by its rim and its broken edge.

## Reduced motion

Row 16. Worn marks are as they were: they never move. Ground: the step's cut is
one still for 500 ms, and the fault is open at once and held 500 ms. Air: the
shells, the pieces, the cross and the parings are one still each, 150 ms. The
signets' band is shut at once and stays through the cast.

## For the renderer

None of the twelve has a signature.

- **The four tethers: `onBody` on her.** `paintOver` for all. The split shades
  take their place from `worn` by `tethersOf`, which J2's shades must read too.
  Whole at once. `OnBodyEnd` 300 ms, the plain fade; `spentBy` is not read.
  Shadow Walk's tie keys on `facing` only.
- **The six that `shadow-step` or return: `impact`, H1's step on `stepped`.**
  `takes` returns `strike.stepped`, so Recall's cast, which only puts the
  status up, plays nothing. All need H1's rule that a strike which only steps
  its caster may play. Ground: the cut. Air: the shells. 250 ms.
- **Swap: `impact`, on `stepped` once `shadow-swapped` sets it** (gap 1). It
  paints the step from `step.from` to her, and back. Ground: both cuts. Air:
  both pairs of shells. 250 ms.
- **Wastrel's Collapse** adds the fault on the hit's `knocked`. Ground, 800 ms.
- **The strips: `impact` with `removalHits`**, on the hit's
  `removedEnchantments`: one piece for Lift, the count up to four for Twilight,
  the quarters for Assault. Air, 300 ms.
- **The signets: `cast`** with H2's band on `progress`. Twilight adds H2's
  brand to its pieces. Malice plays on `casterRemoved`, its length the count of
  parings up to four, with `casterRemovedOnly`; it paints on her. Air, 300 ms.
- **Mark of Instability: `onBody` on the foe**, G1's cut and landing, and the
  tip. `OnBodyEnd` 300 ms, the plain fade. Its `impact` takes only a strike
  with a `knocked` hit: the fault, ground, 800 ms. The cast's hit is `marked`
  and declines.
- **Declined**: every cast with no payoff, Recall's cast, and the hex's cast.
  They keep what the renderer gives them now.

### Gaps, named

1. **`shadow-swapped` is not read by the renderer.** It must set `stepped`, in
   K1. `step.from` is then where the creature stands.
2. **`step` holds only her radius.** The creature's shells take it, so they
   stand a little wide of a small minion. Accepted.
3. **`shadow-stepped-back` does not set `stepped`.** H1 (#6008) changes it.
4. **No field names Recall's ally** or the return point. Accepted (decision 1).
5. **A let-go, a lapse and a strip are one end** (decision 2). An event for the
   voluntary end would be a game-core card; the study does not want it.

### Slice cut

Lane `area:render-4`, after J's last slice, three slices:

- **K1, the steps and the tethers (7)**, rows 1 to 7: the split shade, the tie,
  the swap with gap 1, and the fault for Wastrel's.
- **K2, the strips and the signets (4)**, rows 8, 9, 11 and 12: the pieces, the
  cross and the parings.
- **K3, Mark of Instability (1)**, row 10: the tip, and K1's fault.

K1 needs H1's step and J2's shades; K2 needs H2's band and brand and F2's
ghost; K3 needs G1's cut and K1.

## Out of scope

Any `.ts` under `apps/web/src/render`; any catalogue, status or wire change; the
knockdown pose, the disables and the bar; the spirits' and minions' own bodies;
the status icons; boards I and J.
