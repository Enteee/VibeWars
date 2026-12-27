# Steel ways study: Shadow Arts board J, the stances and the Ways

Part of epic #5273, the Assassin slice: the tenth Assassin board
(`5273-steel-daggers-study.md` § The Assassin board plan). It settles the
other twelve of Shadow Arts, all worn on her: five stances (Dash, Dark Escape,
Shadow of Haste, Unseen Fury, Smoke Powder Defense) and seven enchantments
(Shadow Refuge, Shroud of Distress, Feigned Neutrality, Way of Perfection, Way
of the Fox, Way of the Lotus, and the elite Shadow Form). The count holds: 5 +
7 = 12, and none moves. Built by `scripts/assets/5273-steel-ways-study.mjs` on
`scripts/assets/steel-way-vocab.mjs`, which stacks on I's vocabulary and the
Warrior's stances and copies nothing.

![Board J](5273-steel-ways-study.png)

## Checked first

Against `origin/main` `53951fb8ff` (2026-12-25).

- **Ends by her own act are `status-expired`, not `status-removed`**, in the
  act's own message: Dark Escape and Feigned Neutrality on a hit
  (`weapon-attack.ts:1255`), Feigned Neutrality on a skill use
  (`simulation.ts:6695`). So `spentBy` (a skill) and `endedBySwing` (a swing)
  both tell them from a time end.
- **Way of the Fox counts attacks, not hits**: the fifth attack ends it, hit,
  miss or block, with `status-expired` in that attack's message
  (`weapon-attack.ts:1196`, `status.ts:4627`).
- **Smoke Powder Defense and Way of the Lotus** fire in a message of their own,
  under their own skill id, with the payload and her `status-expired`
  (`triggers.ts:675`). `spentBy` is their own id.
- **Shadow Refuge and Shadow Form** fire at any end, a strip included, in a
  message under their own id (`triggers.ts:405`): a heal on her or no message;
  a `health-loss` on her, or no message at 41 Health or less
  (`effects.ts:2423`). A dead body plays no end.
- **Shadow Form's refusal** is `spell-failed` on the foe, in a message whose
  source is her and whose skill is `assassin.shadow-form`
  (`simulation.ts:6479-6490`). It applies nothing to her, so it moves her
  `firedAt` (`guard-beats.ts`, `FiredBeats`): no new hook. Only a spell with a
  chosen target fails so, checked as the cast finishes.
- **A miss against Shadow Form** is `attack-missed` on her: `guardBeat.kind`
  `missed`. The beat names no attacker.
- **Shadow of Haste's return** is `shadow-stepped-back` on her under its own
  id, with no hit and no `skill-used` (`simulation.ts:10511`), at any end but
  death. H1 (#6008) makes it set `stepped` and lets such a strike play.
- **`OnBodyFrame` has no health**, so Shroud of Distress cannot tell from the
  frame whether it is live.

## Family language

Row 0.

- **The Warrior's marks with their shadow behind them.** Under each mark lies
  the same mark in charcoal with the grey rim, set back 1.2 u. Behind a
  running stride trail lines of her shadow. What only Shadow Arts adds to the
  band is charcoal too: two plates at the flanks, H's cut in small, I's
  smear.
- **The shade**, one shape for the six plain enchantments: a charcoal lens
  8.8 u long and 5 wide, grey-rimmed, its middle 4.6 u off the rim, up her left
  side. The sign on it is steel and says what it does.
- **The form**, Shadow Form's alone: an eight-bladed star of shadow on the
  ground, tips at r+12, valleys at r+4.5, the elite hairline inside its edge.
- **The parted mark.** A mark that her own act spends is cut in two, and its
  halves slip apart with steel on the cut, 250 ms, as her shadow does when she
  steps. Everything else fades, 300 ms.

Palette: H's charcoal, motion-grey rim and steel edge; iron on one lid; the
Energy blue on one bead; the wound red in one seam.

## Beside boards

- **Warrior's stances**: the band, the stride and the teeth, unchanged. The
  Warrior throws a spent mark forward; she cuts it.
- **E**: the hones keep the lower right and its order.
- **G**: Siphon Speed's haste keeps the left shoulder, the shades' third place.
- **H**: the cut and the shells, for the return and for the refusal.
- **I**: the stitches, the burst and the smear over the eyes.
- **A**: the glint.
- **K**: Shadow Walk, Aura of Displacement and Shadow Meld return as Shadow of
  Haste does here, and may wear its tie.

## The twelve

Rank 12, `packages/game-core/src/skills/catalog/assassin.ts` and
`skills/statuses/assassin.ts`.

| Row | Skill                | Type, numbers                                                                                   | What J draws                                             | Its end                                        |
| --- | -------------------- | ----------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ---------------------------------------------- |
| 1   | Dash                 | stance, 5e, 6 s; 50% faster for 3 s                                                             | the stride, four lines of shadow, 27 u                   | fades                                          |
| 2   | Dark Escape          | stance, 5e, 30 s; 25% faster, half damage, 13 s                                                 | the stride, two lines, 18 u; charcoal plates             | parted by her hit; else fades                  |
| 3   | Shadow of Haste      | stance, 5e, 45 s; 15% faster, 34 s                                                              | the stride, two lines, 14 u; the tie                     | H's step back; the mark fades                  |
| 4   | Unseen Fury          | stance, 5e, 45 s; Blind foes cannot block her, 51 s                                             | the teeth in a grey smear                                | fades                                          |
| 5   | Smoke Powder Defense | stance, 5e, 20 s; 8 s, the next hit halved, adjacent foes Blind 5 s                             | charcoal plates with grains                              | parted, with I's burst and smear; else fades   |
| 6   | Shadow Refuge        | enchantment, 5e, 1 s, 8 s; +9 pips, 6 s; at its end +88 if she attacks                          | two stitches on the shade                                | fades; I's stitches if healed                  |
| 7   | Shroud of Distress   | enchantment, 10e, 1 s, 45 s; 54 s, 75% block under half Health                                  | a bare shade; its edge lit under half; a flare per block | fades                                          |
| 8   | Feigned Neutrality   | enchantment, 5e, 0.25 s, 25 s; +7 pips, +80 armour, 8.8 s                                       | two stitches under an iron lid                           | parted by her hit or skill; else fades         |
| 9   | Way of Perfection    | enchantment, 5e, 0.25 s, 30 s; 60 s, 34 Health a critical                                       | a four-point star                                        | fades                                          |
| 10  | Way of the Fox       | enchantment, 5e, 0.25 s, 30 s; 30 s, 5 attacks cannot be blocked                                | a point driven out through it, to r+11                   | parted by the fifth attack; else fades         |
| 11  | Way of the Lotus     | enchantment, 5e, 0.25 s, 20 s; 20 s, the next dual gives 17 Energy                              | two edges and an Energy bead                             | parted, with A's glint; else fades             |
| 12  | Shadow Form (elite)  | enchantment, 10e, 1 s, 60 s; 13 s, foes' spells fail and attacks miss; then she keeps 41 Health | the star                                                 | drawn in, a cut across her, red if it cost her |

## Decisions on the open points

1. **Steel's band in shadow.** Dash, Dark Escape and Shadow of Haste are
   strides: the more speed, the more shadow behind. Dark Escape adds the
   plates for its half damage. Shadow of Haste adds the tie, because she is
   bound to a place. Unseen Fury is a swing mark, so teeth, in the grey that I
   lays over blinded eyes. Smoke Powder Defense is a plate that fires, so its
   plates are loaded and it has no stride. The accent is always flat charcoal:
   no smoke, no violet, no mirrored echo.
2. **The shade is E's hone turned dark.** Crits on her right, shadows on her
   left, past D's eye: 1.15, 1.65 and 2.15 rad left of the bottom. The order is
   fixed, those with a beat first: Refuge, Shroud, Lotus, Feigned, Fox,
   Perfection. Three at most; two with Siphon Speed worn. A mark's place
   changes only when a mark before it comes or goes, E's rule.
3. **Shadow Form is ground art**, because it must be bold and must leave the
   rim to six other marks. A refused spell lights all eight edges and snaps
   H's shells shut on her, 300 ms. A miss lights four edges, 250 ms, with no
   shells. The shells close along her facing: no field names the attacker.
4. **The ends that act.** Each is an `ImpactArt` on its own message beside
   the mark's own end: the step back, the stitches, the red seam, the burst.
   The return adds nothing to the band. The look follows her body, which is
   already home, so the band fades there, under the shells.
5. **Spent by her own act: the cut.** Five can be parted: Dark Escape, Smoke
   Powder Defense, Feigned Neutrality, Fox and Lotus. The frame tells it by
   `spentBy` or `endedBySwing`. The other seven always fade or play the end
   of their own, whatever those two say.
6. **Worn with nothing to show.** Perfection's heal rides the attack's own
   message, with the star and the number already on screen. Unseen Fury's
   unblockable hit has no tell, and Fox shows no count: the wire carries
   neither. Shroud's bare shade says that it is waiting.
7. **Shroud of Distress asks for one frame field**, `health` (0..1, what the
   bar draws). Under half, the edge lights. Without it the mark would promise
   a block it does not have.
8. **No mark at the return point**: no frame field says where it is (H gap 2).

## Reads apart

Row 13.

- **Sprint and Dash**: the same spurs; only hers trail a shadow. **Defy Pain
  and Dark Escape**: four iron plates on the diagonals against two charcoal
  ones at the flanks.
- **Shades and hones**: dark with a steel sign, left; a bright stroke, right.
- **Three refusals**: a star on the ground (Shadow Form), a gold crescent over
  the head (the Monk's guard), a violet charm on a hoop (the mantras).
- **Within the six**, the closest pair is Refuge and Feigned Neutrality. The
  lid tells them apart; both heal, so the likeness is meant.
- **At game zoom** a bare Shroud is nearly lost on a dark floor. Accepted: it
  does nothing then, and its lit edge is clear.
- **The return and I's steps**: the same step on purpose. Nobody at the
  landing and no stitches: she did not choose the moment.

## The stack

Row 14. The fullest rim is Dark Escape's band with three shades and three
hones. Facing sideways all are clear. Facing up or down, a plate (to r+4.4)
runs under the shades' inner half, and the signs stay readable. Four Assassins
in Dash trail sixteen lines, all attached to their runner. The bar line
(#5883): a runner facing down trails her lines up behind the bar, and two of
the star's tips stand 2 u over r+8 at the sides of the head. The bar is painted
over both, as over Steel's own stride.

## Floors

Row 15. Heavenly ground and wet sand: the charcoal is at its strongest and
carries the pale steel. Training Ground: the grey rim draws the star and the
lenses. The hall, the darkest: the star is read by its rim and hairline, the
shades by their signs.

## Reduced motion

Row 16. Worn marks are whole at once and gone at once; no taking ring. A
runner's lines stay, since they do not move against her. The parted mark, the
lit edges with the shells, and the end's seam are one still each, 150 ms; the
star is simply gone. The step back is as I's: the cut on the ground for 500 ms,
the shells for 150. Shadow Refuge's stitches are whole at once and held 400 ms,
being a heal.

## For the renderer

None of the twelve has a signature.

- **All twelve: `onBody`.** Ground, `paintUnder`: the star and the lines of
  shadow. Over the body, `paintOver`: the marks, plates, tie, smear and
  shades.
- **The five stances** key on `moving` and `facing` as the Warrior's do and
  reuse `steel-stances.ts`' stride, teeth and taking ring (150 ms from
  `startedAt`).
- **The shades** find their place in `worn` by `shadesOf`, as E's
  `wardsOf`. The lens draws out in 150 ms from `startedAt`. Shroud keys on
  `health` and flares on `guardBeat` `blocked` for 250 ms, the beat's life.
- **Shadow Form** draws out in 200 ms from `startedAt`. All edges light on
  `firedAt` for 300 ms, four on `guardBeat` `missed` for 250.
- **`OnBodyEnd`, all twelve.** 250 ms parted or 300 ms faded, so `seconds` is 0.3
  and the parted mark is gone early; Shadow Form 400 ms. An end paints
  over the body, so the star's end leaves her disc free (`hollow`).
- **Five strikes, an `ImpactArt` each**, on messages under their own id:
  - Shadow of Haste: H1's step on `stepped`; `takes` declines the message
    that puts the stance up.
  - Shadow Refuge: I's stitches, upright, on her hit's `healedFor` over 0.
    It joins `HEALS` in `skill-signatures.test.ts`.
  - Way of the Lotus: A's glint, `energyOnly`.
  - Smoke Powder Defense: I's burst round her feet and the smear on each hit
    that took Blind. With nobody blinded there is no hit to play on, so the
    end beat plays the burst when it parts and the strike paints the smears
    only.
  - Shadow Form: the seam in red on her hit's `healthLost` over 0, over the
    end beat's steel one, 400 ms.
- **Layers and lives.** Ground: the cut of the return. Air: the shells, the
  stitches, the glint, the seam, 400 ms at most, and the smear, 500 ms. All are
  under `AIR_CAP`.
- **Declined.** Shadow Form's `spell-failed` message lands on the foe and
  keeps the generic cue there. The seven enchantments' casts have no art.

### Gaps, named

1. **`OnBodyFrame` has no `health`.** One field, in J2 (decision 7).
2. **`shadow-stepped-back` does not set `stepped`.** H1 (#6008) changes it.
3. **The beat names no attacker**, so a refusal looks the same from every side.
   Accepted.
4. **Looks are painted in status order.** `smoke-powder-defense` sorts after
   `shadow-refuge` and `shroud-of-distress`, so facing up or down its plate
   lies over their inner half, for 8 s at most. Accepted.
5. **Shroud flares on any block of hers**, whoever gave it, as E's Critical
   Defenses. Accepted.

### Slice cut

Lane `area:render-4`, after I's last slice, three slices:

- **J1, the five stances (5)**, rows 1 to 5: the shadow behind a mark, the
  parted mark, and the borrowed ends (the step back, the burst, the smear).
- **J2, the six shades (6)**, rows 6 to 11, with gap 1.
- **J3, Shadow Form (1)**, row 12.

J1 needs H1's step and I3's powder; J2 needs J1's parted mark and I1's
stitches; J3 needs H1's step only.

## Out of scope

Any `.ts` under `apps/web/src/render`; any catalogue, status or wire change (a
count on Way of the Fox would be a game-core card); the renderer's band,
streaks and crit tint; the status icons; the rest of Shadow Arts (I) and no
attribute (K).
