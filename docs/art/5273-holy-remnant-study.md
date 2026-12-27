# Holy: the remnant: signature study (Monk, board 6)

Part of [#5273](https://github.com/Enteee/VibeWars/issues/5273), the
epic on signature skill visuals by element family, under
[ADR-0070](../adr/0070-signature-skill-visuals.md). The nineteen Monk
skills no Holy board took: twelve with no attribute that were never on a
board, and the seven Smiting Prayers that the smiting board deferred to a
"slice 2" (`5273-holy-smiting-study.md`) which never came. Sixth and last
Monk board. Row 0 is the borrowed language; rows 1 to 14 the skills, one
or two a row; row 15 the stack, row 16 what reads apart, row 17 game zoom,
reduced motion and the edge cases, row 18 four floors.

![Holy remnant study](5273-holy-remnant-study.png)

`node scripts/assets/5273-holy-remnant-study.mjs` regenerates the board.
1.4 px per unit, bodies of radius 14 (`ACTOR_RADIUS`), close-ups 2.4x and
1.9x, game zoom 1 px per unit with bars. Every mark is
`scripts/assets/holy-remnant-vocab.mjs`, stacked on `holy-vow-vocab.mjs`,
which carries the whole Monk chain: the favor, the cleanse (the wipe, the
lift, the draw), the party (the vigil, the rise, the sign), the bond (the
knot, the pull), the guard, the worn, the mend and the statuses (the brand,
the judgement beat, the upkeep mote). The party vocabulary is imported
beside it for the sign and the area circle, which the chain does not carry
up. Nothing is copied.

## Family language

This board has one rule: **the remnant borrows, it does not invent.** Each
skill takes the light of the Holy board whose work it does, and what is new
is only the per-skill name inside that shape and where it fires from, which
the frame's fields decide.

- **The twelve with no attribute are soft.** The six cleanses are
  Protection's: the wipe (a pale arc at r+1 lifting grey smudges off the
  left shoulder), the lift (the violet pane off the right shoulder, half a
  radius, no ray) and the draw (the one grey thread that crosses a floor).
  The three resurrections are the party board's: the vigil (motes from the
  sky onto the corpse, a pool gathering) for the whole cast, then the rise,
  the 14 u column that may stand above the bar. The three maintained skills
  wear the bond board's knot and ride the renderer's upkeep mote.
- **Energy is the hand's** (the vow board). One mote at the Monk's weapon
  hand: it drops in on `energy`, it lifts off and fades on `casterLost`.
  Never an amount, never a thread across the floor. Essence Bond,
  Defender's Zeal, Succor and Purge Signet all say their Energy this way.
- **The seven Smiting skills are edged**: the statuses board's brand in the
  hex slot over a stain, the five worn places on a friend, and the
  judgement beat, a 3.5 u ray on the offender's feet. Soft is help, edged
  is harm; nothing worn reaches past r+6.

What the vocabulary adds, each an existing shape with a name inside it:

- **The hand mote**: one Energy mote, 2.2 u, gold with a glow and a white
  heart, born 3 u over the hand and gone into it, or the reverse.
- **The kept**: a bond's knot with the renderer's upkeep mote on the brass
  ring. Holy Veil, Essence Bond, Succor.
- **The veil end**: the mote leaves the ring first, then one hex pane lifts,
  soft, with no cast glow under it.
- **The pool kept**: Vengeance worn, the vigil's pool left under the risen
  body and running dry over the thirty seconds.
- **The blade hand**: Judge's Insight, the statuses board's hand disc with a
  5.5 u blade of light standing off it, and never a flare.
- **The wrath thorns**: Holy Wrath, four broad thorns at the diagonals where
  Retribution has eight thin ones; the one facing the attacker answers.
- **The tall pane**: Judge's Intervention, Reversal of Damage's pane stood
  on end, 0.25 r by 0.5 r.
- **The pendulum**: Balthazar's Pendulum, an edged rod from a pivot over the
  head to a bob at a shoulder; at the turn it swings to the other side.
- **The zeal brand**: Defender's Zeal, the hex brand with a chevron pointing
  up and a mote over it.
- **The counted rays**: Signet of Mystic Wrath, one 3.5 u ray per
  enchantment in a fan round the foe's feet, 1 to 4.

The palette is the epic's: `#fffaf0` heart, `#ffe9b0` light, `#e8c060`
gold, `#ffd978` motes, `#a87a2a` warm edge, the cleanse board's grey for
the smudges.

## Beside boards

- **Cleanse** (`5273-holy-cleanse-study.md`, `holy-cleanse.ts`). The wipe,
  the lift and the draw are borrowed whole. `cleanse()` (`:281`) already
  parts a hex from a condition by `removedHexes` against `removed`, which
  is all the six cleanses need.
- **Party** (`5273-holy-party-study.md`, `holy-party.ts`). The vigil and
  `rising()` (`:1021`), built to be reused, are the three resurrections.
  The sign over the weapon hand is every signet's cast here.
- **Bond** (`5273-holy-bond-study.md`, `holy-bond.ts`). The knot is the
  three maintained skills' worn mark. Its hook, soft and curling inward, is
  what the pendulum reads apart from.
- **Statuses** (`5273-holy-statuses-study.md`, `holy-statuses.ts`). The
  brand, the five worn places, the judgement beat and the upkeep mote. The
  honor disc at the hand is what the blade hand reads apart from;
  Retribution's eight thorns, what Holy Wrath's four do.
- **Vow** (`5273-holy-vow-study.md`, `holy-vow.ts`). Energy ends at the
  Monk's hand. The hand mote is that rule for a status's own message.
- **Smiting** (`5273-holy-smiting-study.md`, `holy-strikes.ts`). The 6 u
  `holyRay` (`:113`) is Signet of Rage, and the judgement ray's width is
  each counted ray.
- **Guard and worn** (`5273-holy-guard-study.md`,
  `5273-holy-worn-study.md`). Reversal of Damage's flat pane and its
  shatter; the worn board's 6.8 u bloom for a heal on a hit.

## The nineteen

`packages/game-core/src/skills/catalog/monk.ts` (C:) and
`skills/statuses/monk.ts` (S:), `origin/main` `a17ec46236`, rank-12
values. Twelve have no attribute; seven are Smiting Prayers.

| Skill (catalog)                              | What it does, and what reaches the client                                                                                                   | Mark                                                |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| Remove Hex (C:710)                           | 5e, 1 s, 8 s; one hex off the ally; a hit with `removedHexes` 1                                                                             | the lift                                            |
| Purge Conditions (C:1700)                    | 5e, 1/4 s, 20 s; all conditions; a hit with `removed` n                                                                                     | the wipe                                            |
| Signet of Removal (C:2005, elite)            | 0e, 1/4 s, 5 s; if enchanted, one hex and one condition; else `effect-skipped`, dropped at the wire: a bare `skill-used`                    | the sign, the lift and the wipe; skipped, the sign  |
| Purge Signet (C:2846)                        | 0e, 2 s, 20 s; all hexes and conditions, 10 Energy each; `removed`, `removedHexes`, `casterLost`                                            | the sign, the wipe and the lift, the hand mote lost |
| Empathic Removal (C:2406, elite)             | 5e, 1 s, 7 s; the ally and the Monk each lose one of each and heal 50; two hits, `targeted` and not, `healed` 1, `healedFor` 50             | the wipe, the lift and the worn bloom, on both      |
| Martyr (C:2379, elite)                       | 5e, 1/4 s, 10 s; every ally's conditions to the Monk; one hit per giver, `removed`, `removedIds`; `casterApplied` for what landed           | the draw, one thread per giver                      |
| Holy Veil (C:389, S:169)                     | 5e, 1 s, 12 s, upkeep; hexes cast slower on the ally; one hex off at the end, a `monk.holy-veil` message with `removedHexes` 1              | the kept; the veil end                              |
| Essence Bond (C:3125, S:777)                 | 10e, 2 s, upkeep; 1 Energy to the Monk when the ally takes physical or elemental damage; `energy` true, no hits                             | the kept; the hand mote in                          |
| Succor (C:3217, S:877)                       | 5e, 1 s, 10 s, upkeep, on another ally; +1 regen; the Monk loses 1 Energy when the ally casts; `casterLost`                                 | the kept; the hand mote out                         |
| Vengeance (C:3035)                           | 10e, 4 s, 30 s; raise at full, +25 % damage, dies at the end; `raised`, `applied` holds `vengeance`; the death under `skillId` undefined    | the vigil and the rise; the pool kept               |
| Resurrect (C:3885)                           | 10e, 5 s, 8 s; raise at 25 %, where it fell; a hit with `raised`                                                                            | the vigil and the rise                              |
| Light of Dwayna (C:3706)                     | 25e, 4 s, 20 s; every dead party member in the area; one `raised` hit per corpse                                                            | the vigil on each, the rises in one frame           |
| Judge's Insight (C:1347, S:283)              | 10e, 2 s, 10 s; 17.6 s, the ally's attacks holy with armor penetration; `onBody` timed; the wire's `damage` has no type                     | the blade hand, worn only                           |
| Holy Wrath (C:2051)                          | 10e, 1 s, 10 s; 26 s on another ally, 8 hits returned as holy; each a `monk.holy-wrath` message with a `damage` hit; the 8th adds `spentBy` | the wrath thorns; the judgement beat                |
| Judge's Intervention (C:2125, S:427)         | 5e, 1/4 s, 8 s; 10 s, the next fatal blow negated, 150 holy on a nearby foe; a message with a `damage` hit and `status-expired`: `spentBy`  | the tall pane; the beat on that foe; the shatter    |
| Defender's Zeal (C:3331, S:1018, elite)      | 5e, 1 s, 5 s; hex 26 s, 2 Energy to the Monk when the foe hits; `monk.defenders-zeal` message, `energy` true, no hits                       | the zeal brand; the hand mote in                    |
| Balthazar's Pendulum (C:3999, S:1137, elite) | 5e, 1/4 s, 5 s; 21 s, the next foe to knock the ally down is knocked down instead; a message with a hit `knocked`; `stoppedKnockdown`       | the pendulum; the turn and the beat                 |
| Signet of Mystic Wrath (C:2909)              | 0e, 2 s, 20 s; 25 holy per enchantment on the Monk, max 102; `casterEnchantments` and a `damage` hit; at 0, no event at all                 | the sign, the counted rays                          |
| Signet of Rage (C:3782)                      | 0e, 1 s, 20 s; 41 holy, +9 per adrenaline skill on the foe; a `damage` hit                                                                  | the sign, the ray                                   |

## Facts checked on `origin/main` `a17ec46236`

- **None of the nineteen has a signature.** Nothing in
  `apps/web/src/render/holy-*.ts` or `signatures/monk.ts` names one of
  them.
- **The frame's fields** (`skill-signatures.ts`): on a hit `healed` (`:315`),
  `healedFor` (`:317`), `removed` (`:319`), `removedHexes` (`:321`),
  `removedIds` (`:325`), `applied` (`:333`), `enchantments` (`:339`),
  `knocked` (`:352`), `raised` (`:361`), `targeted` (`:363`); on the frame
  `caster` (`:382`), `casterFeet` (`:384`), `energy` (`:387`), `casterLost`
  (`:398`), `casterApplied` (`:400`), `casterEnchantments` (`:408`). On the
  worn frame `startedAt`, `endsAt` (`:604`), and on its end `spentBy`
  (`:665`) and `stoppedKnockdown` (`:689`). Every look on the board keys on
  one of these and on nothing else.
- **`energy` and `casterLost` are booleans**, set at `combat-feedback.ts:469`
  and `:437` from `energy-gain` and `energy-loss` entries on the caster.
  The amount is never on the frame: one mote.
- **Martyr's givers and Holy Veil's bearer are hits only with
  `removalHits: true`** on the art (`skill-signatures.ts:558`,
  `combat-feedback.ts:517`): a `status-removed` becomes a hit on its body
  then. Without it, Martyr's frame has the Monk's `casterApplied` and no
  threads, and the veil's end has no pane to lift.
- **Signet of Removal, unenchanted**, logs `effect-skipped`
  (`simulation.ts:6444`), which the wire drops (`wire.ts:482-484`). The
  client sees a bare `skill-used`: the sign closes, nothing lands. No
  client reads the enchantment to guess.
- **Signet of Mystic Wrath at 0 enchantments logs nothing**: the damage
  effect returns before any event when the amount is 0
  (`effects.ts:2167-2169`). There is no `damage` hit and no impact. The
  card's "plain strike at 0" is for the caster unseen only, where
  `casterEnchantments` is 0 from the snapshot and the hit exists.
- **Vengeance's end is a `death` under `skillId` undefined**
  (`simulation.ts:6899-6910`). `OnBodyEnds.forget` runs for the dead actor
  (`arena-scene.ts:6317`), so no end beat plays, and none is asked for.
- **Balthazar's Pendulum ends by `stoppedKnockdown`**, never `spentBy`. The
  stop is a `status-removed` in the knocker's message, kept by
  `StoppedKnockdowns` (`arena-scene.ts:2751`, read at `:6656`) and counted
  only when the knocker's skill knocks down (`guard-beats.ts:352-430`,
  `knocksIn` follows statuses). The turned knockdown itself is a hit with
  `knocked` on the knocker in the `monk.balthazars-pendulum` message.
- **A status trigger's answer is its own message** under the trigger's
  `skillId` with the Monk as caster (`triggers.ts:680-686`; the reflect at
  `:551`). Holy Wrath, Judge's Intervention, Essence Bond, Succor,
  Defender's Zeal and the pendulum each get an `ImpactFrame` of their own,
  so their beats are `impact` arts, not reads on the worn frame.
- **Taking the three maintained skills twice.** Two Monks on one ally are
  two `onBody` frames, two knots drawn as one knot with two upkeep motes;
  each trigger message is one Monk's, so one hand mote at that Monk only.
- **Judge's Insight's swing** carries `attackDamageType: "holy"` in the
  status (`statuses/monk.ts:283-287`) but the wire's `damage` has amount
  and crit only (`wire.ts:360-367`). No per-swing tell exists.
- **Light of Dwayna's `area`** is 109 u round the caster; the party board's
  soft circle is drawn on the board to show the reach and is not asked of
  the renderer.

## Decisions on the open points

1. **Which light the twelve borrow.** As recommended: the cleanses the
   Protection wipe and lift, the resurrections the party vigil and rise,
   the three maintained the bond knot with the upkeep mote. None of the
   twelve is edged, none has a light of its own. Row 0 is the whole of
   their language.
2. **Energy beats.** The vow rule: one mote at the Monk's hand on `energy`
   or `casterLost`, nothing crossing the floor. Balthazar's Spirit stays
   "no beat" (`holy-statuses.ts:588`): it fires on every hit its bearer
   takes, and a mote per hit would make the Monk's hand flicker all fight.
   Essence Bond fires on a kind of damage, Defender's Zeal on one foe's
   hits, Succor on one ally's casts: rare enough to read.
3. **Judge's Insight per swing.** Cut. The blade hand is a worn mark at the
   weapon hand and never flares; the swing is not tinted. A field that is
   not there is not read.
4. **Signet of Mystic Wrath sizing.** `casterEnchantments` rays, 1 to 4,
   layout only; the float says the damage. At 0 there is no event, so there
   is nothing to draw, which is right: the Monk did no damage. Caster
   unseen, the plain 6 u strike.
5. **Vengeance's end.** The renderer's death and nothing else. The pool
   under the body runs dry over `startedAt` to `endsAt` so the end is seen
   coming, and the death is the end.
6. **The pendulum's end field and the 0 roll.** Read from the code: the
   pendulum sets `stoppedKnockdown`; the 0 roll logs no event. No wire
   change either way.

## Reads apart

Row 16, and the fourth panel of rows 3, 6, 11, 12 and 13.

- **Vengeance and Resurrect** at the stand, not at the rise: the brass
  ring, a full bar and the pool draining against a quarter bar and bare
  ground. The rises are one art.
- **The pendulum and the bond board's hook.** The pendulum is edged gold,
  hangs from over the head and swings over with a white flare; the hook is
  soft, curls inward and opens as a bloom. Smiting turns a blow back,
  Protection takes it: edged against soft.
- **The two panes.** Judge's Intervention's stands on end, Reversal of
  Damage's lies flat, the same gold, edge and shatter. Tall against wide
  reads at game zoom.
- **The two hands.** The blade hand has a line standing off the disc and
  never a mote or a flare; the honor disc has three motes rising, flares on
  every melee hit and rides the upkeep mote. A hand that flares is not
  Judge's Insight.
- **Purge Signet and Purge Conditions**: the same wipe, but the signet
  empties the slot too and its Monk's hand lets a mote go; the sign in the
  cast parts them a second earlier.
- **Holy Veil's end and Remove Hex**: the same lift, two preambles. The veil
  has no cast and its mote goes before the pane; Remove Hex is a Monk's cast
  glow a second before.
- **Holy Wrath and Retribution**: four broad thorns against eight thin;
  Holy Wrath's fade when spent, Retribution's ride the upkeep mote.
- **Defender's Zeal and the Scourges**: the chevron glyph, and a mote
  arriving at a Monk with no ray on the foe, against glyphs that answer
  with a ray.
- **Mystic Wrath and Signet of Judgment**: several thin rays in a fan
  against one broad 8 u pillar.
- **Signet of Rage and Smite** read apart only by the cast, the sign
  against the glow, and that is accepted: both are "holy damage, now".

## The stack

Row 15. The five Smiting worn marks at 1.9x on one ally and its foe: the
blade hand at the weapon hand, the four thorns on the rim, the tall pane at
the chest, the pendulum from a pivot at 1.2 r over the head to a bob over
the left shoulder, the brand in the foe's slot. Five places, as the
statuses board set; the shoulders and the feet stay Shield of Judgment's
and the wheels'. Every answer at once in the second panel shows none
crowds another. Three kept bonds on one ally are one knot and three motes
on the ring. With #5652's bands at game zoom: the thorns reach r+5, the bob
sits inside the rim, the motes on the ring at r+3.25; nothing enters the
column over the bar. The hand mote at its highest is 3 u over a hand that
sits at 0.5 r.

## Floors

Row 18: Training Ground grass `#353926`, the hall `#3a3834`, snow, and the
heavenly ground `#e8dfc8`. Every mark reads by its light on the dark
floors; the smudges are the one grey thing and part from the hall by their
curl and their shadow. On the heavenly floor the light marks lose contrast
and the warm edge and the grey carry them, as on every Holy board. The
upkeep motes on the ring and the hand mote keep their white heart on all
four.

## Reduced motion

Every mark laid whole and held 300 ms, no travel, no mote flight. The wipe
at its end, the pane at its top, the hand mote at the hand with no drop or
lift, the counted rays at full with no gather, the rise at its stand.
Martyr's draw has no thread: the smudges are on the Monk at once. The
pendulum stands on the far side; the thorns and the brand are white for the
frame.

## For the renderer

`apps/web/src/render/skill-signatures.ts` on `a17ec46236` unless named.

- **Remove Hex, Purge Conditions: `impact`**, `cleanse()`
  (`holy-cleanse.ts:281`) as it ships, keyed on `removedHexes` and
  `removed`. Nothing new.
- **Signet of Removal, Purge Signet: `impact`**, the same `cleanse()` with
  the party board's sign for the cast; Purge Signet adds the hand mote,
  lost, when `casterLost` (`:398`) is set, from `caster` (`:382`), with
  `casterBounds` (`:481`) so the drawn box reaches the hand. Skipped
  (no hit), the sign alone: the `cast` art, no `impact`.
- **Empathic Removal: `impact`**, `cleanse()` and the worn board's bloom
  by `healedFor` (`:317`) on each hit; `targeted` (`:363`) is not read, the
  hits sit where their `at` is.
- **Martyr: `impact`** with `removalHits: true` (`:558`): the draw from each
  hit's `at` to `caster`, the smudges landing by `casterApplied` (`:400`),
  capped at `SMUDGE_MOST` (`holy-cleanse.ts:77`). `hitBounds` (`:502`) for
  the givers.
- **Holy Veil, Essence Bond, Succor: `onBody`** on `holy-veil`,
  `essence-bond`, `succor`: the bond board's knot; `endsAt` null (`:605`)
  is kept and the renderer's upkeep mote rides the ring. Holy Veil's `end`
  (`:665`) draws nothing of its own: the lift is the `monk.holy-veil`
  message's `impact`, with `removalHits: true`, keyed on `removedHexes`.
- **Essence Bond, Succor, Defender's Zeal: `impact`** on their trigger
  messages: the hand mote in on `energy` (`:387`), out on `casterLost`,
  with `emptyTarget` (`:509`) since the frame has no hits, and
  `casterBounds`.
- **Resurrect, Light of Dwayna, Vengeance: `cast`** the vigil from the sky
  over the cast, then **`impact`** `rising()` (`holy-party.ts:1021`) on
  each hit with `raised` (`:361`); `hitBounds` for Light of Dwayna's many.
  Vengeance adds **`onBody`** on `vengeance`: the pool under the feet
  draining from `startedAt` to `endsAt`, no `end`.
- **Judge's Insight: `onBody`** on `judges-insight`: the blade hand at the
  weapon hand, no beat, the plain fade.
- **Holy Wrath: `onBody`** on `holy-wrath`, the thorns, `end` with
  `spentBy` fading them with the leaving motes; **`impact`** on the
  `monk.holy-wrath` message: the facing thorn flares and the judgement ray
  lands at the hit's `at`.
- **Judge's Intervention: `onBody`** on `judges-intervention`, the tall
  pane, `end` with `spentBy` the shatter; **`impact`** on its message, the
  ray at the hit's `at`.
- **Balthazar's Pendulum: `onBody`** on `balthazars-pendulum`, `end` on
  `stoppedKnockdown` (`:689`) the swing-over; **`impact`** on its message,
  the ray at the `knocked` (`:352`) hit.
- **Defender's Zeal: `onBody`** on the foe, the zeal brand, timed, the
  statuses board's leaving.
- **Signet of Mystic Wrath, Signet of Rage: `impact`**, the sign for the
  cast; Mystic Wrath fans `min(4, casterEnchantments)` (`:408`) rays round
  the hit, `holyRay` (`holy-strikes.ts:113`) at 0 or for Signet of Rage.

### Gaps, named

- **No gap on the wire.** Every look above keys on a field that exists.
  The amounts cut (10 per removal, +1 regen, 25 %, 66 %, 41, 102, +9) are
  the bar's or the float's and are not asked for.
- **`removalHits: true`** is a flag on the art, not a wire field; Martyr
  and Holy Veil set it.
- **The negated blow** of Judge's Intervention is no event. The bar not
  emptying is the whole tell, and that is accepted.
- **Vengeance's death** carries no skill id. Accepted: the pool ran dry a
  moment before.

### Slice cut

Lane `area:render-2`, serial, each under twelve:

- **A, the cleanses** (rows 1 to 5): Remove Hex, Purge Conditions, Signet
  of Removal, Purge Signet, Empathic Removal, Martyr. The sign, the hand
  mote lost, `removalHits` on Martyr.
- **B, the bonds and the rests** (rows 6 to 10): Holy Veil, Essence Bond,
  Succor, Vengeance, Resurrect, Light of Dwayna. The kept, the veil end,
  the hand mote in and out, the pool kept.
- **C, the Smiting rest** (rows 11 to 14): Judge's Insight, Holy Wrath,
  Judge's Intervention, Defender's Zeal, Balthazar's Pendulum, Signet of
  Mystic Wrath, Signet of Rage. Seven skills but five `onBody` arts with
  their beats and two signet impacts; the split holds as one card, under
  twelve, because every shape is the statuses board's.

## Out of scope

Any `.ts` under `apps/web/src/render`; the pieces borrowed, never
repainted (the wipe, the lift, the draw, the vigil, the rise, the knot,
the brand, the judgement beat, the upkeep mote, Balthazar's Spirit's "no
beat"); any game-core or wire change (an `effect-skipped` on the wire, a
damage type on `damage`, a Vengeance-attributed death, a negated-blow
event); sound, mechanics, game code.
