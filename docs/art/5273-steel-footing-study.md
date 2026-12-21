# Tactics, the stances and the blows: signature study (Warrior slice, board K)

Part of #5273. Board K is the second Tactics board: the ten Tactics
skills that are neither a block (board J) nor a shout (board L): Healing
Signet, Balanced Stance, Steady Stance, Soldier's Stance, Soldier's
Speed, Thrill of Victory, Desperation Blow, Soldier's Strike, Drunken
Blow and Shove. It is chained on board J (the blocks,
[`5273-steel-blocks-study.md`](5273-steel-blocks-study.md)), I (the sword
slashes, [`5273-steel-slashes-study.md`](5273-steel-slashes-study.md)),
H (the sword bleeds,
[`5273-steel-swords-study.md`](5273-steel-swords-study.md)), G (the
smashes on the fallen,
[`5273-steel-smashes-study.md`](5273-steel-smashes-study.md)), F (the
knockdowns, [`5273-steel-hammers-study.md`](5273-steel-hammers-study.md)),
E (the crits and sweeps,
[`5273-steel-sweeps-study.md`](5273-steel-sweeps-study.md)), D (the
wound chain, [`5273-steel-bleeds-study.md`](5273-steel-bleeds-study.md))
and the Strength boards A (the blows,
[`5273-steel-blows-study.md`](5273-steel-blows-study.md)), B (the
stances, [`5273-steel-stances-study.md`](5273-steel-stances-study.md))
and C (the signets,
[`5273-steel-signets-study.md`](5273-steel-signets-study.md)), and keeps
their format. The board is
[`5273-steel-footing-study.png`](5273-steel-footing-study.png), drawn by
`scripts/assets/5273-steel-footing-study.mjs` from
`scripts/assets/steel-footing-vocab.mjs`, which builds on J's
`steel-block-vocab.mjs` (and through it on H's, G's, F's, E's, D's, B's
and A's vocabularies) and on C's `steel-signet-vocab.mjs` for the
breath. Two small hooks sit under it, both output-neutral for the
boards that already use them: A's `stampShape` (the stamp's geometry,
for the fall's clamp) and J's `bandTest` (the bar-band test at a given
half width, with J's `skin`, `ang`, `lineOf` and `BAR_BAND` exported).
This doc holds the reasoning and the renderer notes. The name
`5273-steel-stances-study.*` is board B's, so K is the footing.

**The board.** `catalog/warrior.ts` has exactly 30 skills with a
top-level `attributeId: "warrior.tactics"`, matching #5493's plan of "J
Tactics blocks 12; K Tactics stances/attacks 10; L Tactics shouts 8". J
took the twelve whose own status carries a `block`; L is the eight
`type: "shout"`; K is the other ten. Five are worn: Healing Signet (a
signet with a `whileActivating` status), Balanced Stance, Steady Stance,
Soldier's Stance and Soldier's Speed. Five are blows: Thrill of Victory,
Desperation Blow, Soldier's Strike and Drunken Blow (`type: "attack"`,
melee) and Shove (`type: "skill"`, `touch: true`). None has a signature
yet (`signatures/warrior.ts`, 142 lines, ends with the hammer rows,
`:136-141`).

The family's job here: **the footing.** Every one of the ten is about the
Warrior keeping its feet or spending them. Balanced and Steady keep the
Warrior up; Desperation Blow and Drunken Blow throw it down after the
swing; Shove takes a foe's feet and its stance; Soldier's Stance and
Soldier's Speed are a drill that runs full only under a shout or chant;
Healing Signet is a planted two-second cast; Thrill of Victory and
Soldier's Strike are the plain Tactics blows. K adds no beat where the
vocabulary already has one: the falls are A's fall, the strikes A's bite
and stamp, the stances sit in B's band places, the heal is C's breath,
the Energy is A's glint, crits are E's crit mark, and the random
condition reuses A's wound and H's vein and hamstring where a slice
ships them. K adds only:

- **the footing mark** (Balanced and Steady worn): a steel sole along the
  bottom of B's band, kept apart from B's plate and J's guard marks;
- **the drill** (Soldier's Stance and Soldier's Speed): B's teeth and
  B's stride, lit while `worn` holds a shout or chant, at 40% while it
  does not;
- **the self-fall** (Desperation and Drunken Blow): A's fall on the
  Warrior's own body, in the same strike as the blow, with K's clamp;
- **the push** (Shove): a short level ram from the Warrior's hand to a
  flat palm on the foe's near rim, then A's fall on the foe.

Every look sits on top of what the renderer already draws, and none of it
is repainted:

- the stance band, a flat pale steel circle at r+1.25, its stroke
  r+0.5..r+2 (`body-rings.ts:68-69`), and the speed streaks behind a
  stanced body on the move (`stanceStreak`, `body-rings.ts:232`);
- the weapon pose (`weapon-pose.ts`) and the knockdown pose;
- the cast bar and cast glow with the type colour (`cast-beats.ts`;
  Balanced Stance's stance colour `0xdfe7f1`, `cast-beats.test.ts:70`);
- the condition cues (`body-conditions.ts`), the crit tint and slide
  (`combat-feedback.ts`), the status icons (`status-icons.ts:82`, `:91`,
  `:591`, `:592`, `:737`) and the floats.

**Slices.** The ten split five and five, as the card suggests: K1 rows 1
to 5, **the worn**; K2 rows 6 to 10, **the blows**. See
[Slices](#slices).

## Family language

Row 0: the footing mark at 2.6x, the drill lit and dim, the self-fall and
the push.

| Role       | Hex       | Where                                                                    |
| ---------- | --------- | ------------------------------------------------------------------------ |
| steel      | `#c4ccd6` | the sole, the cleats, the ram, the palm                                  |
| edge       | `#eef3f9` | the lit outer edge of the sole, the ram's top, the palm's face           |
| iron       | `#4a4e58` | every outline, the ram's chevrons, A's fall ticks                        |
| iron dark  | `#262a31` | A's fall ring                                                            |
| spark      | `#fff6d6` | the drill's lit tick, the palm's contact                                 |
| elite gold | `#d4a72c` | A's hairline on Steady's sole, Soldier's Stance's middle tooth, the ram  |
| energy     | `#79c0ff` | A's glint (Steady's trigger)                                             |
| pale steel | `#dfe7f1` | the renderer's stance band and A's fall rim, drawn here, never repainted |

K ships no new hex: every colour is A's or the renderer's. The Bleeding
drop, the Weakness and Crippled cues, the shout ring and the Monk's pour
are drawn only as context.

**The place.** The footing mark lies at one place in B's band: the
bottom, ±0.38 rad round straight down, the sole from r+0.2 to r+2.4 and
its cleats to r+3.6. Not the diagonals (B's plate, π/4 ± 0.42, where the
sole stops), not the flanks (J's guards, 0.3 rad above level), not the
top (Arcane's charms, `arcane-tempo.ts`, and Monk 4A's crescents). A
stance is one at a time (B's rule, `5273-steel-stances-study.md:30-31`),
so the bottom place, shared with J's third guard and B's stride on a
body facing up, never holds two marks at once. The two shapes: **two
cleats** (Balanced, two feet set apart) and **one anchor** (Steady, one
cleat driven down from the middle, the gold hairline along the sole, the
elite). **That is a study-zoom read only.** At game zoom (row 12, first
panel) the sole is a 2-3 px thickening of the band's bottom: it reads as
"the band weighted at its bottom", apart from B's four diagonal plates
and J's three nubs, but Balanced and Steady do not hold apart there. The
status icon names the stance, as it already does.

**The shared beats.**

- **The drill**: B's teeth (Soldier's Stance, three teeth, the middle one
  gold-haired) and B's stride (Soldier's Speed), unchanged in shape. Lit:
  full, a spark-white tick on each tip, while `worn` holds a status whose
  category is `shout` or `chant`. Dim: at 40%, as J's Soldier's Defense
  bars. Lit and dim are a state at body scale, never an amount.
- **The self-fall**: A's fall (the stamp at 2, a full ring, three iron
  ticks) on the Warrior's own feet, ticks thrown away from the foe it
  struck, with no lead-in from anywhere. It is A's `slam`, drawn by A and never
  redrawn; what K adds is where it lands and a clamp on top: the whole
  fall flattens about the feet (0.75, 0.55) until A's own rim
  (`stampShape`) clears every bar band, and whatever of the ring or the
  ticks still lies in a band is cut away.
- **The push**: H's faint lead-in from the hand, then a 12 u blunt level
  ram with two iron chevrons pointing in and the elite's hairline,
  ending on a flat palm pressed to the near rim. It rides H's slash line
  at the foe's chest, from the Warrior's side; it rises 3 u, or steps to
  the waist and the knee, until it clears every bar band, and is left out
  when nothing clears. A's fall follows under the foe on `knocked`.
- **The glint** (Steady's trigger): A's glint at the weapon hand, two
  motes into the chest, on the trigger message's `energy`, with
  `energyOnly`.
- **The ends** are B's: the 300 ms fade, for a stance that runs out, is
  replaced, or is stopped or stripped.

### Beside boards A to J

- **The footing against B's plate and J's guards:** one long sole at the
  bottom, where B's plate is four wide iron plates on the diagonals and
  J's guard is one small shape at three places. Neither is ever worn with
  a K stance.
- **The drill against B's own stances:** the same teeth and stride, so a
  K drill reads as "an attack-speed stance" or "a speed stance", as B's
  do. What K adds is the dim: B's stances are always full.
- **The self-fall against F's knockdown and G's smashes on the fallen:**
  the fall lands under the Warrior that struck, the heavy blow on the foe
  beside it, nothing coming toward the fallen body. F's knockdown has the
  smash's run and the print on the foe and its fall under the foe; G's
  smash comes down onto a body already lying.
- **The push against A's parry and F's smash:** a short level ram and a
  flat palm on the near rim; A's parry is two blades crossing at the
  foe's hand with a spark; F's smash a thick run that hooks onto a slab.
  It is not E's breaker either: the foe's stance ends by its own fade.
- **The breath against Monk heals:** C's three steel strokes drawn in to
  the chest from the shield side, where a Monk heal is a soft gold pour
  from above with a bloom and a ground glow.

## The ten

Rows 1 to 10, each the take or the cast, worn or the blow, the payoff or
the stop, and the end or the other case. Costs, times and numbers are the
catalog's at rank 12 (`catalog/warrior.ts`). No amount ever changes a
mark.

1. **Healing Signet** (signet, 2 s, 4 s, `:411`; `whileActivating`
   `:430`; heal `:437-441`; status `statuses/warrior.ts:368-372`): heal
   154; -40 armor while activating (`healing-signet-armor`,
   `skill-effect`). _Cast_: the renderer's cast bar and glow at the hand
   (`CastFrame.beat`), nothing of ours; the cast beat says "planted" for
   the whole activation. _Impact_: C's breath at the caster on its hit
   with `healed`, over the green float. _On-body_: none. The armor status
   has an icon but `ownStatusesOf` does not walk `whileActivating`, so it
   has no `onBody`; a blow during the cast shows the -40 in the bigger
   float only. _The other case_: at full health no `heal` event comes,
   the strike still plays at the caster (`onCaster`, no hit), and the art
   **paints nothing** (decision 5).
2. **Balanced Stance** (5e, 30 s, `:614`; `:161-165`): 17.6 s (`:643`), cannot be
   knocked down (`preventsKnockdown`), no extra crit damage
   (`ignoresCriticalDamage`); a stop does not end it. _Taken_: the sole
   with two cleats and B's pale ring, 150 ms. _On-body_: the sole. _A
   stopped knockdown_: **no event at all** (`effects.ts:2824-2829` pushes
   `status-removed` only for a status that ends on the stop), so nothing
   of ours; the foe's own art plays and the Warrior stays up. _A
   critical on the bearer_: still `critical`
   (`weapon-attack.ts:766-770`), so the attacker's crit mark plays and
   does not lie. _End_: B's fade.
3. **Steady Stance** (elite, 5e, 4 s, `:5274`, effect `:5299`;
   `:604-624`): 10 s; the next knockdown is stopped and it ends
   (`endsOnKnockdownPrevented`, `:607`); its trigger
   (`bearer-knockdown-prevented`, `:610`) gives strikes and Energy. The
   sole with one anchor and the hairline. _The stop_: the status ends in
   the knocker's message as a `status-removed` (a strip to the client),
   and the trigger's own message, under `warrior.steady-stance` with the
   Warrior as caster, carries an `energy-gain`: A's glint at the hand
   (`energyOnly`), then the plain end. _At full Energy_: `gainEnergy`
   emits nothing (`effects.ts:790-799`), the strikes are dropped
   (`wire.ts:481-483`), so no message is sent: only the plain end.
   _Run out_: the same fade. Never inferred from `endsAt`.
4. **Soldier's Stance** (elite, 5e, 8 s, `:5241`; `:587-600`): 8.8 s,
   attacks 33% faster only while under a shout or chant (`whileUnder`).
   B's three teeth, the middle one gold-haired, **dim without a shout or
   chant, lit with one** (decision 3). The 33% is the renderer's swing.
   _End_: B's fade; a shout running out only dims the teeth.
5. **Soldier's Speed** (5e, 12 s, `:5858`; `:695-708`): 15 s, 15% faster,
   another 15% while under a chant or shout (`moveSpeedMultiplier`,
   `whileUnder`). B's stride over the renderer's streaks, folded to one
   spur while standing (`moving`). The stride always shows, since the
   first 15% needs no shout; only lit and dim change. No hairline.
6. **Thrill of Victory** (5e, 8 s, `:3774`; effects `:3814-3824`): +36;
   strikes if the Warrior has more Health than the foe
   (`target-less-health`, `:3817`). _The take_: the renderer's wind-up.
   _Impact_: A's edge, bite and stamp at 1 (the plain weight). `critical`:
   E's crit mark at the bite. _Blocked_: no hit, nothing of ours. The
   strikes are dropped and the Health test compares amounts: cut.
7. **Desperation Blow** (5e, 7 s, `:4043`; `onFailedToHit` `:4074`;
   effects `:4087-4097`, the caster's knockdown `:4096`): +34, one
   random condition (Deep Wound, Weakness, Bleeding, Crippled), and the
   Warrior is knocked down; on a miss or block, knocked down anyway.
   _Impact_: A's heavy blow on the foe (stamp at 1.4, bite at 1.2, the
   skill id's weight) and **the self-fall** on the Warrior, one strike.
   The condition is the renderer's cue; on `applied`, A's wound
   (`deep-wound`), H's vein (`bleeding`) or H's hamstring (`crippled`)
   only if the slice ships them; Weakness has no Steel mark. _Blocked or
   missed_: the foe is no hit, the Warrior's fall is the only hit and the
   frame's `at` is the Warrior: only the self-fall plays.
8. **Soldier's Strike** (5e, 4 s, `:4615`; `unblockable` `:4640-4646`):
   +34, unblockable while under a chant or shout. _Impact_: A's quick
   blow, the short edge, the stamp at 0.8, the bite at 1. Under a shout
   into a block stance it lands like any hit: "unblockable" is on no
   frame field. Cut. Without a shout, blocked like any blow.
9. **Drunken Blow** (5e, 7 s, `:5897`; `onFailedToHit` `:5929`; effects
   `:5941-5951`, the caster's knockdown `:5950`): as Desperation Blow,
   identical in data. **One look**, weighted alike; only the skill id
   tells them apart, and at game zoom they read the same. With Balanced
   worn, the Warrior's own fall is stopped (`byFoe` false still stops
   it), so no Warrior hit: the foe's blow alone. With Steady worn, Steady
   ends in the Warrior's own message and its trigger's glint plays.
10. **Shove** (elite, 5e, 0.75 s, 10 s, `:4746`; `touch` `:4762`;
    effects `:4774-4783`): 63 typeless, the foe's stance ends
    (`remove-status`, `category: "stance"`), the foe is knocked down.
    _Cast_: a real cast bar and the renderer's glow, nothing of ours.
    _Impact_: **the push** from the hand, then A's fall under the foe on
    `knocked`; never `critical` (no attack). _A foe in a stance_:
    `removedIds` holds it on the foe's hit, and that stance's own look
    plays its plain end (a strip, `spentBy` `null`); no second "stance
    broken" mark, no E breaker. _No stance_: the push and the fall. _A
    foe that cannot be knocked down_: `knocked` false, the push alone.

## Reads apart

Row 12, all at game zoom, 1 px/unit. The footing against B's plate, J's
guard and the bare ring, and Balanced beside Steady: the sole reads as
"the band weighted at its bottom", only just; the two K shapes do not
hold apart. The drill against B's own Tiger Stance and Sprint: the same
teeth and spurs, told apart only by lit and dim. The self-fall against
F's knockdown and G's smash on the fallen: where the fall lands, and
whether anything comes toward the fallen body. The push against A's
parry and F's smash, and C's breath against a Monk heal. At game zoom
the per-skill reads that hold are all at body scale: the fall, the push,
the drill's lit and dim, and the edge's length (Soldier's Strike's
short edge against Thrill's full one). Desperation against Drunken and
Balanced against Steady collapse to one look each, and the board says
so.

## The stack

Row 13, the card's scene. A Warrior due south of a foe, in Steady
Stance, takes the foe's hammer knockdown: no fall; the sole fades (the
`status-removed` in the knocker's message) and the trigger's message
glints at the hand. Beside it at 1 px/unit: a Warrior in Balanced Stance
lands Desperation Blow and stays up, no `knocked` reaching it
(`effects.ts:2824-2829` stops the caster's own fall too, `byFoe` false);
a stanceless Warrior's Drunken Blow is blocked by a foe in a J stance
(J's flare) and the Warrior falls alone. Then a Warrior Shoves a foe in
B's Tiger Stance: the push, the fall, Tiger's own plain end. Then
Soldier's Stance with "Charge!" worn, teeth lit, beside Soldier's Stance
with no shout, teeth at 40%.

## Floors

Row 11, the kit (Balanced worn, Soldier's Stance lit, Desperation Blow's
self-fall, Shove) on the Heavenly act tone, coast wet sand, Training
Ground grass and the hall. The sole and the ram carry their iron
outline, so on the pale floors they read by the outline and on the dark
ones by their steel face and lit edge. A's fall ring is iron-dark with a
pale rim, so it holds on every floor. The drill's spark ticks are the
faintest thing on the Heavenly floor; the teeth's iron outline carries
them. The elite gold is the only warm note.

## Reduced motion

Row 13: one frame held 300 ms, as on boards A to J. The sole is still;
the self-fall is the bite and the fall at once, the ticks out; the push
is the ram on the rim and the fall; the dim teeth are a state, not a
motion. B's taking ring is cut.

## Slices

- **K1, the worn** (5, rows 1 to 5): Healing Signet, Balanced Stance,
  Steady Stance, Soldier's Stance, Soldier's Speed. `onBody` (the footing
  mark, the drill's lit and dim from `worn`), B's fade, C's breath as a
  `healed` impact at the caster for Healing Signet, and the glint as an
  `energyOnly` impact for Steady's trigger. It needs nothing that is not
  on `origin/main`: A's glint (`steel-blows.ts`), B's taking ring, stride,
  teeth and fade (`steel-stances.ts`) and C's breath (`steel-signets.ts`)
  have shipped.
- **K2, the blows** (5, rows 6 to 10): Thrill of Victory, Desperation
  Blow, Soldier's Strike, Drunken Blow, Shove. Impacts: A's blows at the
  skill ids' weights, E's crit mark, the self-fall with K's clamp, the
  push, and `hitBounds` for the self-fall. It needs H1 (#5588) on
  `origin/main` first if it reuses H's vein and hamstring; without H1 it
  ships the condition cues alone and adds the marks later.

## For the renderer

Checked against `origin/main` (c831ade079) on 2026-12-21:

- `packages/game-core/src/skills/effects.ts`, `skills/status.ts`,
  `skills/statuses/warrior.ts`, `skills/catalog/warrior.ts`,
  `skills/triggers.ts`, `skills/weapon-attack.ts` and
  `match/simulation.ts`;
- `packages/game-session/src/wire.ts`;
- `apps/web/src/render/combat-feedback.ts`, `skill-signatures.ts`,
  `steel-blows.ts`, `steel-vocab.ts`, `guard-beats.ts`, `body-rings.ts`,
  `body-conditions.ts`, `cast-beats.ts`, `holy-guard.ts`,
  `status-icons.ts` and `signatures/warrior.ts`.

Every file:line reference in the card still holds on `c831ade079`. Two
small notes: the knockdown case's `status-removed` push is
`effects.ts:2827` inside `:2824-2829` (the card cites both ranges, both
right), and `stanceStreak` is now `body-rings.ts:232` (J cited `:209`).

- **The self-fall rides the blow's message.** A melee attack lands its
  effects, `onCritical`, `onBlocked` and `onFailedToHit` riders into one
  `events` array (`weapon-attack.ts:1786-1797`), so the caster's
  `knockdown` (`on: "caster"`, catalog `:4074`, `:4096`, `:5929`,
  `:5950`) is in the same message as the foe's hit. Any `knocked-down`
  makes a hit (`combat-feedback.ts:403-404`), the caster's included. On
  a block (`attack-blocked`, `weapon-attack.ts:1728`) or a miss
  (`attack-missed`, `:1718`), the foe has no hit (a block counts only on
  a touched body, `combat-feedback.ts:480-485`), so the Warrior is the
  only hit and the frame's `at` (the first hit) is the Warrior.
- **Telling the self-fall from a foe's knockdown.** Key on the hit being
  the caster: its `at` equals `frame.casterFeet` (both lifted feet,
  `skill-signatures.ts:296`, `:373`). Not `casterDown`: it is read from
  the snapshot on arrival (`combat-feedback.ts:542`,
  `knockdownRemaining > 0`), may not yet show this fall, and is also true
  for a Warrior already down. One, not both, and the hit is the fact.
- **`blowImpact` would swing at the Warrior.** `struck` keeps every hit
  with `damage > 0 || knocked` (`steel-blows.ts:148-150`), and
  `blowImpact` paints the edge and the bite on every struck hit
  (`:219-240`). The Warrior's own hit is `knocked` with `damage` 0 (the
  caster's own loss never counts, `combat-feedback.ts:372`), so a plain
  `blowSignature` for Desperation or Drunken Blow would paint an edge
  and a bite from the Warrior at itself. K2 filters the caster's hit out
  of the edge and the bite and paints only the fall on it.
- **The self-fall's direction.** `paintFall` throws its ticks away from
  `swingOf(frame, hit).from` (`steel-blows.ts:184`), the caster's feet:
  for the caster's own hit that is the hit itself, no direction. K2
  throws them away from the foe: the hit with `targeted`
  (`combat-feedback.ts:446-448`), or, with no foe hit, back from the
  Warrior's own `facing`.
- **The self-fall is a hit outside `bounds`.** The impact's `bounds` is
  round the frame's `at`, the foe on a hit, so the Warrior's fall needs
  `hitBounds` (`skill-signatures.ts:464`, #5486), as Mirror of
  Disenchantment's splash does, or a bounds covering both bodies.
- **Balanced Stance's stop sends nothing.** The `knockdown` case
  (`effects.ts:2817-2843`) returns before `knocked-down` when
  `preventsKnockdown`; it pushes `status-removed` only for statuses that
  end on the stop (`endOnKnockdownPrevented`, `status.ts:4980-4996`).
  Cut: the worn sole is the read. A knockdown-prevented event would be a
  developer's card.
- **Steady Stance's stop.** `endOnKnockdownPrevented` ends Steady (no
  `preventsFoeKnockdown`, so `byFoe` false ends it too) and records a
  `knockdown-prevented` change with the fired trigger
  (`status.ts:4993`); `triggers.ts:335-345` fires it with the status's
  source, the Warrior, as `sourceId`, so `frame.caster` is the Warrior.
  Its `adrenaline-gain` effect emits an `adrenaline-gained` event, which
  the wire drops (`wire.ts:481-483`); its
  `energy-gain` sets the frame's `energy` (`combat-feedback.ts:410-411`)
  and plays at the caster for an `energyOnly` art (`playsAtCaster`,
  `:214-222`). At full Energy `gainEnergy` emits nothing
  (`effects.ts:790-799`) and the message is not sent. The end itself is
  a `status-removed`, which `SpentEnds.add` never reads (it takes only
  `status-expired`, `guard-beats.ts:162-168`), so `spentBy` is `null`
  and `endedBySwing` false (`skill-signatures.ts:577`, `:583`): a strip.
  No `guardBeat` comes either, so `brokeOn` (`holy-guard.ts:433-436`)
  stays false. **The end is the plain fade; the glint alone tells the
  stop.** A `removedBy` on `status-removed`, or a render-only join of the
  end to the trigger message in the same tick, would be a developer's
  card (decision 2).
- **The drill's shout.** `OnBodyFrame.worn` holds every status id on the
  body (`skill-signatures.ts:545`); `findStatusDefinition(id)?.category`
  is `"shout"` or `"chant"`, already imported (`skill-signatures.ts:8`).
  Key on the status's category, as J's Soldier's Defense does.
  `moving` (`:519`) folds Soldier's Speed's stride.
- **Healing Signet's armor status has no `onBody`.** `ownStatusesOf`
  (`skill-signatures.ts:786-817`) walks `apply-status`,
  `maintain-status`, `caster-gains-status` and ground auras, never
  `whileActivating`. Adding it would be a render-only change and a
  developer's card; not needed, since the cast beat says "planted".
- **Healing Signet at full health.** No `heal` event; the `skill-used` on
  the caster sets `onCaster` (`combat-feedback.ts:497-499`), so the
  strike plays at the caster with no hit (`playsAtCaster`). The art reads
  the caster's `healed` and paints nothing when it is 0 or absent.
- **Soldier's Strike's unblockable state is on no field.** The
  `unblockable` condition is the caster's statuses
  (`catalog/warrior.ts:4640-4646`), and `ImpactFrame` carries none. Cut.
- **Shove's stance.** `remove-status` runs before `knockdown` in Shove's
  effects, so a foe in Balanced or Steady loses it and then falls. The
  removed id lands in `removedIds` on the foe's hit
  (`combat-feedback.ts:451-460`); the stance's own `onBody` end plays it
  as a strip. A foe already down, or with a non-stance stop, shows
  `knocked` false: the push alone.
- **The condition.** `applied` holds the rolled status
  (`combat-feedback.ts:487-493`); the renderer's cue for it is
  `body-conditions.ts:49-60` (`weakness` maps to `weakened`). A's wound,
  H's vein and H's hamstring are optional marks over it.
- **`casterBounds`** (`skill-signatures.ts:443`, #5403): the push starts
  at the hand; Steady's glint is at the hand (A's `handBounds`). Each
  sets it.
- **Nothing reaches r+8 over any body**, the health bar line, in any
  direction (#5549). Rows 14 and 15 ask it the hard way with each body's
  line dashed. K measures a bar band to the dashed line's full width
  (r+8 up 16 u, r+7 either side), wider than H's 17 u. The sole stops
  at r+3.6, under a due-south foe's line at 18 u. The push rides H's
  slash line at the foe's chest, which sits above the Warrior's band
  with the foe due north; it rises 3 u when its palm would dip into that
  band, and steps to the waist or knee when a neighbour's band covers
  the chest; H's lead-in steps round every band. The fall (A's
  `slam`) flattens about the feet, then has every band cut out of it.
  In a crowd at 1 px/unit, much of the fall is cut, and that is the rule
  working.
- **Dead or invulnerable foes** take no hit and draw nothing (`struck`,
  `steel-blows.ts:148-150`).
- **Where the art sits.** Ten entries in `signatures/warrior.ts` after
  the hammer rows: four stances as `onBody` keyed on their status ids,
  Steady also with an `energyOnly` impact; Healing Signet as a `healed`
  impact at the caster; four attacks and Shove as impacts. The art sits
  on the stance band, the streaks, the weapon pose, the cast bar and
  glow, the knockdown pose, the condition cues, the crit tint and slide,
  the status icon and the floats, and paints none of them.
- **Cuts:** Balanced's stop, Soldier's Strike's unblockable state,
  Thrill's Health test and strikes, every adrenaline beat, Healing
  Signet's armor, and every amount: the damage, the heal, the -40, the
  15%, 30% and 33%, the strike and Energy counts, the stance lengths.

## Decisions

1. **The footing mark.** One sole at the band's bottom for both, two
   cleats for Balanced, one anchor and the hairline for Steady. At game
   zoom they collapse to one shared "footing" look and the icon names
   the stance.
2. **Steady's stop.** A's glint on the trigger message's `energy`, then
   the plain fade; nothing but the fade at full Energy. No `endsAt`
   guess, no new field.
3. **The drill.** Lit while `worn` holds a shout or chant, at 40% without
   one, for both Soldier's Stance (teeth) and Soldier's Speed (stride).
   Soldier's Speed's stride shows at all times.
4. **The self-fall.** A's fall on the Warrior's own hit in the same
   strike, keyed on the hit's `at` matching `casterFeet`, no lead-in,
   ticks away from the foe, clamped. Kept apart from F's knockdown by
   where it lands.
5. **Healing Signet at full health:** nothing. A breath with nothing to
   give would say a heal happened.
6. **The shove.** The push from the hand (`casterBounds`), then A's fall
   on the foe; the foe's stance end left to its own look.
7. **Weights and elites.** Every weight from the skill id: Thrill the
   plain blow, Soldier's Strike the quick one, Desperation and Drunken
   the heavy one, one look for both. The elite hairline on Steady
   Stance, Soldier's Stance and Shove only.

## Open points for the architect

- **Balanced and Steady are a study-zoom read only.** At game zoom both
  are the band weighted at its bottom (row 12). The alternative, one
  shared mark from the start, would lose nothing in game and the close
  read in replays; the study keeps the two shapes, since they cost
  nothing extra.
- **The drill's lit tick.** The card asks for lit and dim only; the
  study adds a spark-white tick on each tip when lit, so lit reads as
  more than "not dim" on the pale floors. Drop it if opacity alone is
  wanted.
- **The self-fall's clamp in a crowd.** With a foe on every side at 1
  px/unit, most of the ring is cut (row 14). The fall is still told by
  the lying pose and the ticks that clear. Recommended: keep the cut
  rather than shrink A's ring below 0.55.
- **Which slice the glint lands in.** Steady's glint is an impact, the
  only one in K1 besides the breath; it could move to K2. The study
  keeps it in K1: it needs nothing K2 adds.

## Out of scope

- Boards A to J and their slices (#5451, #5485, #5490, #5502, #5503,
  #5524, #5525, #5538, #5539, #5549, #5553, #5554, #5573, #5574, #5588,
  #5589, #5592, #5593, and board J's, not yet cut).
- Tactics board L, shouts (8): Watch Yourself!, "Charge!", Victory Is
  Mine!, "Retreat!", "Shields Up!", To the Limit!, "Fear Me!", "None
  Shall Pass!".
- No attribute M (12): Distracting Blow, "For Great Justice!",
  "Coward!", Frenzied Defense, Flurry, "You're All Alone!", Skull Crack,
  Wild Blow, "On Your Knees!", Grapple, Distracting Strike, Symbolic
  Strike.
- Any game-core or wire change: a knockdown-prevented event, a
  `removedBy` on `status-removed`, the caster's statuses on
  `ImpactFrame`, `whileActivating` in `ownStatusesOf`.
- The renderer's own pieces: the stance band and streaks, the weapon
  pose, the cast beat, the knockdown pose, condition cues, crit tint and
  slide, status icons and floats.
- Study "intent" and adrenaline beats, sound, mechanics and game code.
  Player docs: none.
