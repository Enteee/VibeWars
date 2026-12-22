# Steel scythes study: Scythe Mastery board B, the release

Study for #5273's Dervish slice, board B: the eight Scythe Mastery attacks
that spend one of the Dervish's own enchantments, on a hit or a miss. It is
the second Dervish board and stacks on board A
(`5273-steel-scythes-study.md`, the reap) as Assassin B stacked on
Assassin A: it takes A's reap, bite, round, sand and mirrored sweep
unchanged, draws the beat A named and left (the release), and adds only
what the release and its two strips need. It is a study: a doc, a board and
the script that regenerates both; nothing here is in the game yet
(`apps/web/src/render/signatures/dervish.ts:5` is still
`DERVISH_SIGNATURES: SignatureTable = {}`, and slice 1A, #5737, is signed
but not merged, so `steel-scythes.ts` does not exist on `origin/main`).

- Board: `5273-steel-releases-study.png` (1076 x 5520, 1783 KB), drawn by
  `scripts/assets/5273-steel-releases-study.mjs` at 2 px/unit (bodies
  28 px), with close-ups at 2.6x and game-zoom panels at 1 px/unit.
- Kit: `scripts/assets/steel-release-vocab.mjs`, stacked on A's
  `steel-scythe-vocab.mjs` (and through it the whole Steel kit). It adds
  only the release, the strip and the elite hairline on the crescent, and
  changes nothing it borrows. The script borrows K's clamped fall
  (`steel-footing-vocab.mjs`) and Assassin B's second star
  (`steel-dual-vocab.mjs`) as they are.
- Code: `packages/game-core/src/skills/catalog/dervish.ts`,
  `packages/game-core/src/skills/weapon-attack.ts`,
  `packages/game-core/src/skills/effects.ts`,
  `apps/web/src/render/combat-feedback.ts` and
  `apps/web/src/render/skill-signatures.ts`, every line number verified at
  `origin/main` `b9f061013c`, 2026-12-22.

The epic's Steel line is "white steel, motion blur, … dervish sand". A spent
the sand once, as a thin line off the crescent's tail and as the draw-in.
B spends it a second time, the other way: **sand leaving the Dervish**. The
architect's prayer line ("enchantment states read as a sand shroud on the
Dervish") is board C's; B draws only the moment one of those enchantments
is spent by a scythe, and never the shroud.

## Family language

A Dervish spends a blessing to make the reap bigger. The family's job on
this board is that **a released reap reads as a reap that cost the Dervish
something**, apart from A's plain reap, at game zoom and from real events,
and that a board-B attack that released nothing reads as A's reap alone.
Each attack has five beats: the wind-up is the renderer's pose; **the
release** is ours, at the Dervish, as the enchantment goes; the reap is A's;
the land is A's bite on each body struck; the payoff is a borrowed mark, the
strip, or nothing.

- **The release** (every message that removed a Dervish enchantment from
  its caster). One short ring of 14 matte sand grains shed outward off the
  Dervish, about `casterFeet`, from r+2 to r+6 over the travel: each grain
  A's `#d6bf8e` over A's `#7d6744` shade dot, 1.1 u at full spread, with a
  0.8 u shade tail 3.2 u long pointing back at the body it left. Every
  other grain sits 1.2 u in, a quarter step turned so none sits on the
  vertical. It plays with the land and leaves over the strike's life; it is
  never held and never worn. The reverse of A's draw-in, which is three
  streams in to the chest from the front: the release is all round, out,
  no streams.
- **The released reap: no change.** A's crescent, bite and sand as drawn,
  for every one of the eight. The release and the payoff carry the
  difference (Decision 4).
- **The strip** (Irresistible Sweep's stance, Rending Sweep's
  enchantment). One small steel sliver peeled off the struck foe's far rim
  (away from the Dervish) and lifted 3.5 u clear: a lune 9 u along the rim,
  2.6 u thick at its middle, its ends turned out, `STEEL.steel` at 0.95
  with a 0.7 u iron outline and A's lit edge `#eef3f9` outside; a 1.4 u
  dark iron notch just inside the rim where it came from. One mark per hit
  that lost one, never per count.
- **The elite hairline** (Wounding Strike, Reaper's Sweep): Warrior A's
  gold `#d4a72c`, 0.7 u, just inside the crescent's lit edge wherever the
  lune is thicker than 2.2 u, in the crescent's clear runs only. It is the
  skill's, not the release's: it is drawn released or not.

**The ring is the read.** At game zoom a released reap is A's crescent plus
a dotted ring round the Dervish herself, a little wider than her body, all
round her; nothing of A's is at her except the draw-in, which comes from
the front only. The grains are 1 px at game zoom: the ring reads by its
count and its evenness, a ring of dots, not as any one grain.

**The release holds three lines.** Not Earth's: no puff, chunk, crack,
disc, wash, rim or ochre, nothing on the ground; fourteen hard grains in the
air, leaving. Not Holy or Paragon gold: matte, unlit, nothing from above.
Not C's shroud: one beat, at the spend, gone with the strike; when C draws a
worn shroud it simply ends under the ring (Decision 7).

## Beside board A

- **The reap, the bite, the round, the sand, the mirror**: A's, unchanged,
  for every board-B skill. The crescent passes through every struck hit
  (`damage` > 0, the primary first), cut at bands, the bite slid or left
  out, as A's § Floors. Pious Assault's splash takes A's round on `damage`
  ≥ 2, from the counts, as A's three splash skills.
- **The draw-in**: A's (Victorious Sweep, sand in). No board-B skill draws
  it: Twin Moon Sweep's heals come from the spend, and sand in and out from
  one message would muddle the one idea (Decision 8).
- **The crit**: E's mark at the bite, per hit, as A.
- **Cleave-all**: Eremite's Attack strikes every adjacent foe when
  released (`cleavesAllWhen`, `dervish.ts:747`). A's crescent through every
  struck hit carries it with no new shape, as A's plan said.
- **What B adds**: the release, the strip and the elite hairline. Nothing
  else, and no new hex: the sand pair is A's (`SAND_GRAIN`, `SAND_SHADE` in
  1A), the gold is `ELITE_GOLD` (`steel-vocab.ts:37`).

## The eight

Values at rank 12. "Fields" are what the look keys on; `casterRemoved` is
the render-side field of Decision 1, not on `ImpactFrame` today. Attack
class `melee` on Pious Assault and Twin Moon Sweep changes nothing: cleave
keys on the wielded weapon (`cleaveVictims`, `weapon-attack.ts:221-240`).

| Skill (catalog)                      | Cost, time    | Spends      | Fields                                                                          | Look                                                                 |
| ------------------------------------ | ------------- | ----------- | ------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Wounding Strike (`:291-361`), elite  | 5e, 0 s, 3 s  | on hit      | struck hits; `applied` holds `bleeding`, and `deep-wound` exactly when released | reap, bites, hairline; Bleeding and Deep Wound cues; the release     |
| Eremite's Attack (`:718-773`)        | 5e, 0 s, 6 s  | on hit      | struck hits (four or more proves cleave-all; one to three do not)               | reap through every hit, bites; the release                           |
| Reaper's Sweep (`:1355-1395`), elite | 7 adr         | on hit      | struck hits; `applied` holds `crippled`; `knocked` exactly when released        | reap, bites, hairline; Crippled cue; K's fall on `knocked`; release  |
| Pious Assault (`:1399-1425`)         | 5e, 0 s, 12 s | hit or miss | struck hits; `damage` ≥ 2 where the splash added to a blow                      | reap, bites; A's round on `damage` ≥ 2; the release; recharge cut    |
| Wearying Strike (`:1474-1516`)       | 6 adr         | hit or miss | struck hits; `applied` holds `deep-wound`; `casterApplied` holds `weakness`     | reap, bites; Deep Wound cue; the release; Weakness is the renderer's |
| Irresistible Sweep (`:1566-1606`)    | 5 adr         | hit or miss | struck hits; `removedIds` holding a stance on a struck foe                      | reap, bites; the strip; the release; unblockable cut                 |
| Rending Sweep (`:1650-1687`)         | 6 adr         | on hit      | struck hits; `removedEnchantments` ≥ 1 on a struck foe                          | reap, bites; the strip at each; the release                          |
| Twin Moon Sweep (`:3156-3217`)       | 7 adr         | at release  | struck hits; `damage` 2 on a body (both strikes landed); the caster's `healed`  | reap, bites; Assassin B's second star on `damage` 2; the release     |

Rows 1 to 8 are the eight, each with the released case, the same skill with
nothing to spend, the case left and a close-up or game-zoom panel. "Spends"
is the catalog's: on a hit only (Wounding, Eremite's, Reaper's, Rending:
the loss sits in `effects`, which land on the hits), hit or miss (the loss
also rides `onFailedToHit`: `PIOUS_ASSAULT` `:91`, `WEARYING_STRIKE_EITHER_WAY`
`:130`, Irresistible's `[LOSE_DERVISH_ENCHANTMENT]` `:1589`), or at release
(Twin Moon's `onRelease`, before any blow, `weapon-attack.ts:1644-1653`).

GW1 (`hub wiki`, live): Twin Moon Sweep "always attacks only once … both
attacks from this skill hit simultaneously", so it is one reap that bites
twice, never a dual and never Warrior I's twin pass. Eremite's Attack's
wiki notes (removed even on a miss; the foes hit are those adjacent to the
user) are not modelled: the catalog spends on a hit and cleaves round the
target (`weapon-attack.ts:1663-1680`). The study draws the catalog.

## Decisions on the open points

1. **The release's source: as recommended.** A render-side
   `ImpactFrame.casterRemoved: readonly string[]`, the status ids of the
   message's own `status-removed` events on its caster, in event order,
   filled in `signatureStrikeOf` from the `removed` map it already builds
   (`combat-feedback.ts:412-419`) as `casterApplied` is from `applied`
   (`:533`), and passed through where `arena-scene.ts:5599` passes
   `casterApplied`. No wire field, no game-core change. The code proves it
   is needed: the caster's removal is read but counted only on a body that
   is already a hit (`:475-486`), and the caster is a hit only through a
   heal, which Twin Moon Sweep alone gives, and not even that at full Health
   (`applyHeal` pushes nothing when nothing is missing, `effects.ts:701-702`).
   `removalHits` (`skill-signatures.ts:495`) would make the caster a hit and
   start every other look on her: not used. The look keys on
   `casterRemoved.length > 0`, and draws one ring whatever the length.
2. **A release with no hit: as recommended.** The ring plays at the
   Dervish through a `casterRemovedOnly` opt-in on `ImpactArt`, as
   `casterLostOnly` (#5517, `skill-signatures.ts:489`): `playsAtCaster`
   (`combat-feedback.ts:235`) gains
   `(strike.casterRemoved.length > 0 && art.casterRemovedOnly === true)`.
   Set on Pious Assault, Wearying Strike, Irresistible Sweep and Twin Moon
   Sweep only, the four that spend on a miss. Nothing at the foe.
3. **The release's look: as recommended, drawn.** The ring of grains shed
   outward, matte, the reverse of A's draw-in, never a disc or a puff.
4. **The released reap: no change.** The crescent is the same released or
   not; the ring and the payoff carry it. A fuller sand or a second ghost
   would be a body-scale change keyed on the same `casterRemoved`, so it
   adds no fact the ring does not already show, and it would be a second
   read of the release in a place (the crescent) where the cluster cuts
   take parts of it away.
5. **The two strips: as recommended.** One shared small mark at the struck
   body, from `removedIds` (a stance, by its definition's category) for
   Irresistible Sweep and `removedEnchantments` ≥ 1 for Rending Sweep. Steel,
   not the stance ring's pale or the enchantment ring's brass, so one shape
   serves both. E's unstance (three stance-ring pieces along a chop) is a
   stance's and a chop's; the strip is neither.
6. **Cuts: as recommended.** Pious Assault's faster recharge (a
   `recharge-faster` on the caster's bar, on no impact field), every
   unblockable (Irresistible's and Twin Moon's, read in game-core,
   `weapon-attack.ts:1724-1725`, on no event), and every amount, each with
   no tell.
7. **Board C's end beat: as recommended.** When C gives a Dervish
   enchantment an `onBody` end on `spentBy`, a board-B skill's spend draws
   B's ring only, never both. The architect confirms when C is cut.
8. **One addition: no draw-in on Twin Moon Sweep.** Its caster hit holds
   `healed` 1 (unreleased) or 2 (released), but at full Health it holds
   nothing; the heals are not a tell and are the floats'. The ring and
   `damage` 2 carry the release.

## What the frame says, confirmed

Each claim the issue left to the study, against `b9f061013c`:

- **The release is not on the frame today.** `ImpactFrame`
  (`skill-signatures.ts:365-428`) has `casterApplied` (`:389`) and no
  `casterRemoved`. `signatureStrikeOf` (`combat-feedback.ts:337`) reads
  every `status-removed` into `removed` (`:412-419`) but folds it only into
  a body already in `hits` (`:478-486`). Confirmed, with one exception
  above: Twin Moon's caster hit carries the spent id in `removedIds` when a
  heal landed.
- **`signatureStrikeOf` counts removal only on bodies already hit.**
  Confirmed (`:475-486`), unless the art sets `removalHits`.
- **The release on a miss has no hit.** Confirmed for a lone target:
  `riders(rule?.onFailedToHit ?? [], failed)` (`weapon-attack.ts:1796`)
  runs the spend with no `damage` event. With a neighbour, Pious Assault's
  splash on a miss does make hits (row 4, panel 4).
- **One `status-removed` per message however many foes the cleave lands
  on: confirmed for the hits, contradicted for a mixed message.** The loss
  is a caster-side effect (`effectActsOnCaster`, `effects.ts:3952`,
  `remove-status` from the caster `:3989-3990`), so `resolveSkillEffects`
  runs it once for all the hits (`:4198`), and the `if removed` that
  follows holds for every target (`:3805-3812`). But for the three
  hit-or-miss skills a single strike lands the hits' effects
  (`weapon-attack.ts:1793`) and then the failed victims' `onFailedToHit`
  (`:1796`) in the same message: a cleave that hits one foe and misses or is
  blocked by another spends twice (two `status-removed`, when two are
  there), and a Wearying Strike whose Dervish had exactly one enchantment
  then reads `caster-lacks` on the second pass and takes Weakness as well.
  For the art this changes nothing (one ring per message, keyed on
  `casterRemoved`, never on Weakness); the game-core fix is #5749 (miss
  riders fire only when the attack hit no one), out of this study's scope
  (§ Gaps).
- **The payoffs are real fields.** `applied` (`skill-signatures.ts:327`),
  `knocked` (`:341`), `removedEnchantments` (`:317`), `removedIds` (`:319`),
  `damage` (`:302`) and `healed` (`:309`) on `ImpactHit`; `casterApplied`
  on the frame. Confirmed.

## Reads apart

- **A released reap, A's reap** (row 0, row 9 panel 2): the ring at the
  Dervish is the only difference, at game zoom and up close. That is the
  point: what B adds is what the Dervish paid.
- **The release, A's draw-in, Earth's dust** (row 9): out, all round, in
  the air; in, from the front, in streams; soft ochre puffs on the floor.
- **Twin Moon, Warrior I's twin pass, Assassin B's dual** (row 10): one
  crescent and two stars on the foe; a slash and a second blade crossing
  back; two thrusts from two hands meeting at one landing.
- **Eremite's cleave-all, A's three-body reap** (row 2): four bites in one
  crescent and the ring, beside three bites and no ring. Below four, only
  the ring tells them apart.
- **Reaper's fall, F's smash** (row 3, row 10): a low crescent through a
  lying foe with K's fall on the floor; a thick iron trail over the top
  ending in a print.
- **The strip, A's bite, E's unstance** (row 10): one lit sliver at the far
  rim; a chevron at the near rim; three pale ring pieces skidding along a
  chop.

## The stack

Row 11, and the scenes folded into skill rows:

- **Each released skill beside the same skill with nothing to spend**
  (rows 1 to 8, panels 1 and 2).
- **Wearying Strike unreleased** (row 5): the Weakness on the Dervish
  (`casterApplied`), the renderer's cue, no ring; on a miss, nothing of
  ours.
- **Eremite's on four foes beside on two** (row 2).
- **Pious Assault hit and missed, with neighbours** (row 4): released on a
  hit with three mutually adjacent foes, each counts 3 and gets the round;
  missed alone, the ring only; missed on both (a Blinded Dervish) beside a neighbour, the splash
  makes two hits that draw as A's reap (§ Gaps).
- **Twin Moon released beside unreleased** (row 8): `damage` 2 and the
  second star, against `damage` 1.
- **Reaper's knockdown** (rows 3, 10), on one foe and on three.
- **Irresistible on a foe in a stance** (row 6), and on one in none.
- **Rending through three enchanted foes** (row 7), and with one bare.
- **A foe due north and due south, every r+8 dashed** (row 11, panel 4):
  § Floors.

## Edge cases

- **Several Dervishes** (row 11, panel 1): one message each. The ring is at
  the Dervish whose own message holds `casterRemoved`, per message; the
  payoffs per hit. Two releases on one foe are two rings at two Dervishes.
- **The caster dead or gone** (row 11, panel 2): `casterFeet` is
  `undefined` (`skill-signatures.ts:373`): no ring, and no crescent (it is
  centred there). The payoffs on the hits still land; the strip is drawn
  from the hit's `at`, away from the hit's own `facing`.
- **A release with no struck hit** (rows 0, 4, 5): the ring alone, through
  `casterRemovedOnly`. A miss that spent nothing is nothing of ours.
- **A foe on another layer** (row 11, panel 3): not cleaved
  (`cleaveVictims` reads `floors`, `weapon-attack.ts:221-240`), not a hit,
  not reached. Its band is still tested: every body drawn counts.
- **A mixed message that spends twice** (§ What the frame says): one ring.

## Floors

Row 12: the released reap with the strip, and the ring alone, on the four
floors the issue names. On the hall `#3a3834` and the Training Ground grass
`#353926` the grains are the lightest warm thing on the floor and read at
once; their shade tails all but vanish, which is fine: the grain carries
it. On heavenly ground `#e8dfc8`, the palest, the grains go pale on pale and
the ring reads by its shade dots and tails, a dotted ring of dark ticks
pointing in; the strip reads by its iron outline and notch. On Sandstone
Steps (`#5e5441`), sand on sand, the grains are two steps lighter than the
floor with a shade dot and tail each, and read as grains because they stand
in one even ring round a body, never scattered.

**The bar band.** Nothing of ours lies over any body's r+8 line within its
column, measured as #5652's `overBand` (`steel-vocab.ts:252`), the
Dervish's own included. The ring stays inside r+6 (its top grain, grown by
its radius, ends about 1 u under her own line), so it never meets her own band;
its risk is a foe's band over her. Two rules carry it:

1. a grain (grown by its radius and 0.2 u) or its tail that would lie in
   any band is left out; the rest of the ring stays;
2. the strip starts at the far rim, its upward lean clamped to 0.15 as E's
   unstance, and slides down the rim in 0.15 rad steps, both ways, only
   ever downward on screen, at most 15 steps, until the sliver and its
   notch are clear; otherwise it is left out.

The script measures the release and the strip on one foe over 360 facings
of the pair at 39 u:

| Facings at 39 u            | Share |
| -------------------------- | ----- |
| ring whole                 | 58.6% |
| ring trimmed (75% or more) | 14.7% |
| ring cut                   | 21.7% |
| ring gone                  | 5.0%  |
| strip slid down the rim    | 0.6%  |
| strip left out             | 8.1%  |

The cut and gone cases are the foe south of the Dervish: she stands inside
its column over its line, and only the grains under that line survive; due
south none does (row 11, panel 4, right). The payoff and A's crescent
carry those facings. The strip is left out when the foe stands due north,
over her own line, and slides when a neighbour's band covers the far rim.
**Groups stack.** A search of the panel found no way to set three foes
round a target and the Dervish within reach with no body over another's
line; B's three-foe scenes put the Dervish in no foe's band, so her ring is
whole, and the upper cleaved foe 4 u over the lower one's line. A's row,
with the Dervish north of the target, would lose the ring entirely.

**The band check.** The script registers every point of the crescent
(grown by its half-width), every bite, every grain and tail, every strip
point, the hairline and the second star it draws, tests each against every
body in its panel with its own copy of `overBand`, and throws on any hit;
it runs the same test over the 360 facings. It passes: 5,208 points in the
panels and 17,221 in the facings, none over a band.

## Reduced motion

Row 13: one frame held 300 ms, no travel of ours, no shake. The ring is a
still at its full spread (r+6), every grain at once, nothing flying out;
the strip is drawn lifted; A's crescent is a still with its ghosts as
lines; the fall is drawn whole. The 300 ms fade in and out is the only
motion. No B art shakes the camera. The renderer's floats and cues keep
their own rule.

## For the renderer

Hooks per skill id, through `SkillSignature.impact`, in A's
`steel-scythes.ts`. Every beat reads `ImpactFrame`/`ImpactHit` fields
`signatureStrikeOf` fills, plus `casterRemoved` (Decision 1). No wire field,
no game-core change. `casterBounds` (`skill-signatures.ts:443`, #5403) must
cover the ring round the hand's body (r+6 plus a grain, about 21.5 u from
`casterFeet`); `hitBounds` (`:464`, #5486) must cover the strip (out to r+6.6 with its
curl) on cleaved hits past `bounds`.

- **The release**: when `frame.casterRemoved.length > 0` and `casterFeet`
  is defined, the ring about `casterFeet`, its 14 grains travelling from
  r+2 to r+6 over the first 300 ms and fading over the last third, every
  grain and tail tested against every body on the frame (the Dervish at
  `casterFeet` and every hit with its own `tall`). Once per message.
- **`dervish.wounding-strike`**: A's reap and bites through the struck
  hits, the elite hairline; the release. Bleeding and Deep Wound are the
  renderer's cues. No miss case.
- **`dervish.eremites-attack`**: A's reap and bites through every struck
  hit; the release. No count test.
- **`dervish.reapers-sweep`**: as Wounding, and K's fall (`paintFall`,
  `steel-vocab.ts:568`, under `clampOf`, `steel-footing.ts:363`) at each
  hit with `knocked`, thrown from `casterFeet`.
- **`dervish.pious-assault`**: A's reap and bites; A's round under each hit
  with `damage` ≥ 2; the release. `casterRemovedOnly`.
- **`dervish.wearying-strike`**: A's reap and bites; the release.
  `casterRemovedOnly`. `casterApplied` `weakness` draws nothing of ours.
- **`dervish.irresistible-sweep`**: A's reap and bites; the strip at each
  struck hit whose `removedIds` holds a status of category `stance`; the
  release. `casterRemovedOnly`.
- **`dervish.rending-sweep`**: A's reap and bites; the strip at each struck
  hit with `removedEnchantments` ≥ 1; the release.
- **`dervish.twin-moon-sweep`**: A's reap and bites; at each struck hit
  with `damage` ≥ 2, the second star (the renderer's gold star again, 5 u
  further out along the bite's normal, Assassin B's `STAR_STEP`), drawn only
  when clear; the release. `casterRemovedOnly`. The caster's heal hit is
  never on the crescent and draws no draw-in.
- **Timing**: as A, the reap and bites 400 ms then the fade to 0.7 s; the
  release with the land, out over 300 ms, gone with the fade; the strip
  and the fall with the land.

### Gaps, named

Each needs data the client lacks. None is added; each is cut or is a card.

- **The release itself**: not on the frame. A render-side card adds
  `casterRemoved` and `casterRemovedOnly` (below). Without it, the release
  reads only through the payoffs, and Eremite's on one to three foes and
  every whiffed release show nothing of B's.
- **Released or not with no payoff** (Eremite's on ≤ 3 foes, Irresistible
  on a foe in no stance, Rending on bare foes, Pious with no neighbour):
  the ring alone. Nothing else says it.
- **A splash from a blow** (Pious Assault, A's gap): no flag. A missed Pious
  beside a neighbour makes splash hits that draw as A's reap.
- **The double spend in a mixed message** (§ What the frame says): a
  game-core bug, not a look's, fixed by #5749: miss riders fire only when
  the attack hit no one, so the loss runs once per use, as GW1's "lose 1
  Dervish enchantment" reads.
- **Unblockable, the recharge, the amounts**: +8, +8, +13, +17, 35, 75%,
  18, 26, 17 s, 13 s, 9 s, 3 s: none drives anything.
- **"Enchanted"**: never read from the snapshot or the effect bar; only
  `casterRemoved`.

### Slice cut

- **The developer card first, `area:render`**: render-side
  `SignatureStrike.casterRemoved` / `ImpactFrame.casterRemoved` from the
  message's own `status-removed` events on its caster (as `casterApplied`,
  #5486), and the `casterRemovedOnly` opt-in in `playsAtCaster` (as
  `casterLostOnly`, #5517), with their tests in `combat-feedback.test.ts`.
  No wire field, no game-core change, no protocol bump. It must merge before
  B's slice.
- **1B, the release** (rows 1 to 8): all eight in one slice, under the
  epic's ~12, in `area:render-3` after 1A (#5737). It adds to
  `steel-scythes.ts` the ring, the strip and the hairline on A's crescent,
  and fills eight entries in `DERVISH_SIGNATURES`; it borrows K's fall and
  Assassin B's second star (or the renderer's star with `STAR_STEP` 5 u,
  if Assassin B's slice has not merged). It does not split: every one of the
  eight is A's reap plus the ring, and the strip and the second star are
  one small mark each.

## Out of scope

- Board C and the three prayer lines: the enchantments, their worn sand
  shroud, their own ends.
- A's nine and slice 1A.
- The renderer's own pieces (A's list): the figure, the pose, the arc, the
  swing flash, the gold star, the crit tint, the floats, the condition cues
  (Bleeding, Deep Wound, Crippled, Weakness), the stance and enchantment
  rings, the lying pose.
- Any game-core or wire change: an unblockable flag, a "was enchanted"
  flag, a recharge event, the double spend.
- Sound, mechanics and game code.
