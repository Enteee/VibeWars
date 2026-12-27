# Dark souls study: Soul Reaping and the two gazes

Part of epic #5273, the Necromancer slice: the last Necromancer board, the one
`5273-dark-blood-study.md` promised. It settles twelve skills: the nine of Soul
Reaping, the two with no attribute (Gaze of Contempt, Grenth's Balance) and
Vital Transfer. None moves out. Built by
`scripts/assets/5273-dark-souls-study.mjs` on
`scripts/assets/dark-souls-vocab.mjs`, which stacks on the curses' vocabulary,
and through it on the statuses' and Blood's, and copies nothing.

![The souls](5273-dark-souls-study.png)

## Checked first

Against `origin/main` `a17ec46236` (2026-12-27).

- **At a death the hex is already gone.** The snapshot goes out before the
  combat message (`match-host.ts:1989`, `:1999`) and a death ends every status
  first (`simulation.ts:9856`). So `bearerStatus` (#5647), which looks for the
  bearer in the snapshot at the message, finds nobody. Both death payoffs
  need another way to find the corpse (gap 1).
- **Reaper's Mark's death names no body**: a message under its id with
  `energy` and no hit. A Necromancer whose Energy is full gains nothing, so
  there is no event and no payoff.
- **Icy Veins' death** has the splashed foes as hits, each `damage` 1, and no
  corpse. With no foe near, there is no message.
- **A heal or a gain on a full bar sends nothing.** Lost Souls on a failing foe
  with both the Necromancer's bars full looks the same as on a healthy one.
- **A removal alone makes no hit**: Contempt and Foul Feast need `removalHits`
  or `emptyTarget` (`skill-signatures.ts:509`, `:558`).
- **Grenth's Balance at equal Health** sends neither side anything.
- **Vital Transfer's id** is `necromancer.blood-renewal-lite`.

## Family language

Row 0.

- **Blood goes to the hand, a soul goes to the eyes.** Blood takes the blood: a
  maroon thread with droplets, to the palm (#5332). Soul Reaping takes the soul:
  a pale wisp, to the eyes.
- **The wisp.** A pale head 3.4 u in radius with a light core, a 12 u tail, over
  a smoke shadow 1 u wider. It leaves a hollow ring at the chest it came from.
  350 ms, bowed 8 u.
- **The arrival.** Both eyes lit pale, 300 ms. The eyes are at 0.8 of the
  body's height over its feet. The board's flat discs show them at 0.58 r, as a
  face seen from above; a figure in play stands, and row 16 is the one to build
  from.
- **Only on a real gain**: `energy`, or the Necromancer's own `healed`. One wisp
  for both together. Nothing gained, nothing flies: where the skill had a
  target, a shut puff of smoke on its chest, with no pale in it.
- **The cast** is the family's smoke at the hand. A 1/4 s cast keeps the
  casting board's short beat.

Palette: `DARK_PULSE` `#b9a0d8` with a core `#f1eaff`; the family's smoke and
rim; maroon only where blood moves; the ring's own brass on Contempt's motes.
Never blue: that is Ether's Energy.

## Beside boards

- **Blood** (#5332): Angorodon's Gaze keeps its thread and its gaze whole.
- **Curses**: the leech, its landing and its fade, under all three hexes.
- **Statuses B**: the price, the gift thread, and the vein that Masochism and
  Hexer's Vigor must not look like.
- **Corpse**: the wisp leaves a corpse and takes nothing from it. No pull on the
  body, no green.
- **Chill**: Icy Veins has no frost and no blue.

## The twelve

`packages/game-core/src/skills/catalog/necromancer.ts` (line) and
`skills/statuses/necromancer.ts`.

| Row | Skill                           | Type, numbers                                                                     | What the board draws                                       | Its end                         |
| --- | ------------------------------- | --------------------------------------------------------------------------------- | ---------------------------------------------------------- | ------------------------------- |
| 1   | Signet of Sorrow (:1655)        | signet, 1 s, 30 s; damage, recharges at once near a corpse                        | two pale tears down the foe                                | none                            |
| 2   | Signet of Lost Souls (:2208)    | signet, 0.25 s, 8 s; foe under half: Health and Energy                            | the wisp to the eyes; else the shut puff                   | none                            |
| 3   | Gaze of Contempt (:2390)        | spell, 10e, 2 s, 10 s; foe over half loses all enchantments                       | the gaze; a brass mote per enchantment; else the shut puff | none                            |
| 4   | Angorodon's Gaze (:4338)        | spell, 5e, 1 s, 10 s; steals Health, Energy if you have a condition               | the gaze, Blood's thread to the hand; on Energy the wisp   | none                            |
| 5   | Grenth's Balance (elite, :4180) | spell, 10e, 0.25 s, 10 s; half the Health gap, either way                         | one pour, giver to taker                                   | none                            |
| 6   | Foul Feast (:3458)              | spell, 5e, 0.25 s, 4 s; an ally's conditions to you, Health and Energy for each   | a thread with a clot per condition; then the wisp          | none                            |
| 7   | Reaper's Mark (elite, :2610)    | hex, 5e, 1 s, 10 s; 30 s, degeneration, Energy if the foe dies                    | the leech and a sickle; at the death the wisp              | the curses' fade                |
| 8   | Icy Veins (elite, :2655)        | hex, 10e, 1 s, 5 s; damage, 30 s, nearby foes are hit if the foe dies             | the leech and pale veins; at the death the burst           | the curses' fade                |
| 9   | Wail of Doom (elite, :2945)     | hex, 1e, 0.25 s, 15 s; sacrifice, 5.2 s, all attributes 0                         | the price; the leech and a black mouth                     | the curses' fade                |
| 10  | Masochism (:3591)               | enchantment, 5e, 1 s, 20 s; 30 s, Energy at each sacrifice                        | a soul coiled round the heart; it lifts to the eyes        | fades                           |
| 11  | Hexer's Vigor (:4320)           | enchantment, 5e, 0.25 s, 10 s; 10 s, regeneration, ends on a skill that is no hex | a soul at each hip                                         | spent: both torn away; or fades |
| 12  | Vital Transfer (:26)            | spell, 5e, 1 s, 4 s; sacrifice, heals an ally                                     | the price; Blood's gift thread to the ally                 | none                            |

## Decisions on the open points

1. **Icy Veins' death is a burst of the soul, no frost.** A pale ring opens at
   the corpse and a soul runs low along the ground to each foe hit, 300 ms, then
   one dark pulse on each. No thin cold edge: no field says cold, and pale
   veins with a cold edge would be the chill board's.
2. **The payoffs with no hit.** Reaper's Mark: the wisp from the corpse to the
   eyes, once the renderer can find the corpse (gap 1); if it cannot, the
   arrival alone. Not a wisp from the west: a soul from empty ground says the
   wrong thing. Masochism: from the Necromancer's own heart to their own eyes,
   250 ms, never leaving the body.
3. **Grenth's Balance is one pour**, as wide either way, with three souls on it,
   chest to chest. A hollow on the giver, a swell on the taker, 500 ms. The
   direction is the hits': whoever has `healthLost` gives. It does not go to
   the eyes: it is a scale, not a take.
4. **Vital Transfer stays**, with no new shape: the price, then the gift thread
   with droplets.
5. **Cut, to the bar only**: Sorrow's instant recharge, Foul Feast's half
   recharge on Disease, and Wail's attributes. Under half, over half, near a
   corpse and "you have a condition" are never tested by the client.

6. **Counts.** A mote per enchantment and a clot per condition, four at most.
   Nothing else is counted.
7. **Hexer's Vigor has two ends.** Spent by a skill (`spentBy` set): both souls
   torn outward and down, 300 ms, since the foe should see the healing stop.
   Run out or stripped: they fade in place.

## Reads apart

Row 14.

- **The three hexes** differ by where they sit: the sickle down one side, the
  veins over the whole body, the mouth in the middle. The leech under all three
  says Dark hex first.
- **Masochism, Hexer's Vigor, Blood Renewal**: heart, hips, chest to hand; pale,
  pale, maroon.
- **Lit eyes**: the arrival is pale and gone in 300 ms; Awaken the Blood's are
  maroon and worn. Sorrow's tears are on a foe.
- **Contempt and Strip Enchantment**: whole motes fall; a ring tears in two.
- **The two gazes, Jaundiced and Oppressive Gaze**: the beam is the same.
  Jaundiced's green and Oppressive's press do not appear here; Contempt adds
  brass, Angorodon's maroon.

## The stack

Row 15. The Necromancer's fullest body, a vein, the coil, the hip souls and an
arrival, stays inside r+6. The foe's: all three hexes under one leech, the
mouth drawn last, over the veins, since it is the shortest and the worst.

**The load.** A flight is one wisp for 350 ms per message, whoever sent it; two
Necromancers reaping one corpse are two wisps to two pairs of eyes. A burst has
one soul per foe hit.

**The bar line (#5883).** In play the bar starts at `tall` + 8 over the feet
(`lineY`, `steel-vocab.ts:246`). The eyes sit at 0.8 of `tall` with 7 u of smoke
round them, so on a 28 u figure they top out at `tall` + 1.4. A flight ends at
the brow and may pass over a bar on its way to it for some of its 350 ms, as the
life thread does; none stays there.

## On a standing figure

Row 16, on heavenly ground, a figure 2 r tall: the arrival with its flight,
Sorrow's tears, Masochism's lift and Angorodon's two flights. Everything on the
face is placed by height; by the radius it would sit at the waist.

## Floors

Row 13. Hall and Training Ground: the pale strokes are strongest and the lit rim
(#5289) carries the smoke. Wet sand: the wisp's head is close to the floor's own
light and only its smoke shadow draws it, so the shadow is not optional.
Heavenly ground: dark smoke with a light heart. The marks on the bodies do not
change.

## Reduced motion

Row 15. A flight is one still for 300 ms: the hollow, the wisp half way, the
eyes lit. The pour stands whole, 300 ms. The burst is open at once with a soul
at each foe, 300 ms. The tears are at full length and the motes on the ground.
Worn marks never move, so they are as they were; Hexer's Vigor's spent souls
fade in place.

## For the renderer

None of the twelve has a signature.

- **The takes: `impact`.** Sorrow on a `damage` hit. Lost Souls, `emptyTarget`:
  the wisp from the `targeted` hit on `energy` or the caster's `healed`, else
  the puff. Contempt, `emptyTarget`: the gaze always, the motes on
  `removedEnchantments`, else the puff. Angorodon's: `lifeThread` and
  `gazeBeam` from `dark-steals.ts`, the wisp on `energy`, bowed 22 u over the
  thread. Its thread ends at a hand held out toward the foe, a body's radius
  from the middle line at half the height: `caster` is at 0.75 of the height,
  1.4 u under the eyes, and would run blood and soul together. Foul Feast,
  `removalHits`: the clots on `removedIds`.
- **Grenth's Balance: `impact`**, from the `healthLost` hit to the `healed` one.
- **The hexes: `onBody`** on the foe, the curses' leech with the second mark.
  End: the curses' fade, 300 ms. The cast's hit is `marked` (Icy Veins' with
  `damage`) and only the leech's landing plays.
- **Their payoffs: `impact`**, not the hex's end (the #6045 ruling). Reaper's
  with `energyOnly`. Icy Veins' on a strike with `damage` and no `marked`.
- **Masochism, Hexer's Vigor: `onBody`** on the Necromancer; Masochism's
  `impact` with `energyOnly`; Hexer's Vigor's end reads `spentBy`.
- **The price: `cast`.** Wail of Doom and Vital Transfer cast with
  `priced(2, DARK_CAST)` (`dark-gifts.ts:329`), a fixed count, droplets first and
  the smoke after. Neither impact reads `casterPaid`: that comes with the landing
  message, after the smoke, and would play the price twice.
- **Vital Transfer: `impact`** on the ally's `healed`, the gift thread alone. A
  full ally has no hit, so no impact plays; the price was the cast's and has
  already been seen.
- **The eyes: 0.8 of the height, everywhere.** `EYES_AT` (`dark-gifts.ts:477`),
  to be exported.
  - On a hit, where the tears start: `hit.at` raised `EYES_AT` of `hit.tall`.
  - The arrival, every flight's end and both gazes' beams: `casterFeet` raised
    `EYES_AT` of the caster's height. The frame has no height, but the hand
    gives it: `casterFeet.y - caster.y` over `CASTER_HAND`, as `bearerTall`
    does (`spirit-riders.ts:226`). One helper, one point, so Angorodon's beam
    starts where its wisp lands. Not `eyesOf(caster)`, 8 px over the hand: on a
    28 u figure that is 1 u over the head.
  - Masochism's lift ends at that same point. It is an `impact`, so it takes
    `upBody` with `casterFeet` and that height, from 0.5 to `EYES_AT`; its
    coil is worn and takes `upBody(frame, 0.5)`.
- **Bounds.** `casterBounds` round the hand it is given, tall enough for the
  eyes and their smoke just over it; `hitBounds` for the burst's foes.
- **No caster in view**: no flight and no arrival; the body's side alone.

### Gaps, named

1. **The corpse behind a death payoff.** Two ways, one each, both in slice 2.
   - **Icy Veins: one line in game-core, for the architect to sign.** Its
     `bearer-dies` trigger (`statuses/necromancer.ts:521`) takes
     `logsArea: true` (#5412), as Putrid Bile's has. The strike then plays where
     it burst: the frame's `at` is the corpse and `radius` the splash's, as
     `PUTRID_BILE` reads them (`dark-verata.ts:512`). It is exact with two
     bearers dying at once, and changes no number.
   - **Reaper's Mark: renderer only.** It has no splash, so no area. The scene
     already keeps the bodies of the snapshot before (`previousBodies`, handed
     to a strike as `before`, `arena-scene.ts:2466`). The one body that was
     alive and wearing the hex there and is dead now is fed as the frame's
     `source`. `ActorStatus` carries no caster, so two such bodies are a tie: no
     source, and the arrival plays alone. This reads one status id and a death,
     not a timing.
2. **Full bars hide a gain** (Checked first). Accepted: the look says what came,
   not what was tried.
3. **Contempt that finds nothing**: no enchantment and under half look the
   same. Accepted.

### Slice cut

Lane `area:render-3`, serial, two slices as the card proposed:

- **Slice 1, the takes (6)**, rows 1 to 6: the wisp, the eyes, the hollow, the
  puff, the tears, the motes, the pour and the clots.
- **Slice 2, the worn (6)**, rows 7 to 12: the sickle, the veins, the mouth, the
  coil, the hip souls, the burst and both halves of gap 1. It needs slice
  1's wisp.

## Out of scope

Any `.ts` under `apps/web/src/render`; any catalogue, status or wire change (a
corpse-near flag, a damage type on a hit, a Health fraction) but the one line of
gap 1; the Soul Reaping
passive, which is an attribute; sound; the status icons.
