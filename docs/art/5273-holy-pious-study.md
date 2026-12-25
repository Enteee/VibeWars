# Holy: the pious: signature study (Dervish, Mysticism board G)

Part of [#5273](https://github.com/Enteee/VibeWars/issues/5273), the
epic on signature skill visuals by element family, under
[ADR-0070](../adr/0070-signature-skill-visuals.md). The nine Mysticism
skills that are neither enchantments nor forms: three steel attacks, two
touches, three stances and one held charge. Seventh Dervish board, third
of Mysticism, after E (`5273-holy-zeal-study.md`), whose board plan it
follows. Row 0 is the marks; rows 1 to 9 one skill each; row 10 the stack,
row 11 what reads apart, row 12 the facings, the load and reduced motion,
row 13 four floors.

![Holy pious study](5273-holy-pious-study.png)

`node scripts/assets/5273-holy-pious-study.mjs` regenerates the board.
1.4 px per unit, bodies of radius 14 (`ACTOR_RADIUS`), close-ups 3.4x and
2.4x, game zoom 1 px per unit with bars. Every mark is
`scripts/assets/holy-pious-vocab.mjs`, stacked on `holy-zeal-vocab.mjs`
(E: the wash, the Monk's answer and ray), `steel-release-vocab.mjs` over
`steel-scythe-vocab.mjs` (A and B: the reap, the bite, the release) and
`steel-stance-vocab.mjs` (the Warrior's band marks). The neighbours in
rows 10 and 11 are drawn by their own vocabularies. Nothing is copied.

## Family language

These nine say what a prayer is worth when it is not worn: struck with,
spent, given, or held back for the next one. Five marks are new, and each
is an existing mark with one thing changed:

- **The lit edge**: A's crescent with its outer edge in Holy's light
  `#ffe9b0` over the warm edge `#a87a2a`, where it is steel. Her
  enchantment paid.
- **The light crescent**: the same path filled with light at 0.6, no
  steel, no sand, no ghosts, no bite. The weapon does no damage.
- **The taken light**: an arc of light on a foe's far rim, lifting 0.35 r
  and thinning to nothing in 0.2 s. It lost an enchantment.
- **The gift**: a wash lit in her for a beat, seven motes from her chest
  to the ally's, the Monk's answer bloom there. Her health, given.
- **The held light**: a soft glow 5.5 u in radius on the chest, no heart,
  no edge. A light waiting for the next prayer.

The stances add none: they are the Warrior's teeth and stride with the
lit side in the Dervish's sand `#e0a040`. **Light on steel means an
enchantment paid for it**: one rule for the crescent's edge and for the
stride of Pious Haste's run. The palette is E's and A's.

## Beside boards

- **A and B, the scythe** (`5273-steel-scythes-study.md`,
  `5273-steel-releases-study.md`). The three attacks wear A's shapes; the
  spend is B's fourteen grains, unchanged, with no swing under them.
- **E, the zeals.** The wash, the end beat and the payoff in its own
  message are E's. What Rending Touch, Pious Haste or Pious Fury spends
  plays its payoff there and not here. The held light lies inside the
  wash's inner edge and takes no slot.
- **C and D, Earth** (`5273-earth-dust-study.md`,
  `5273-earth-vows-study.md`). Matter, low on the rim. Row 10 puts the
  hem under the held light.
- **The Warrior's stances** (`5273-steel-stances-study.md`). Same shape,
  same meaning; the lit side says whose. None of the Warrior's prices
  (nicks, drag, charge) is here, because she pays none of them.
- **The Monk** (`5273-holy-healing-study.md`,
  `5273-holy-smiting-study.md`, `5273-holy-cleanse-study.md`). The bloom
  and the ray are borrowed whole; the column from the sky and the wipe are
  not.

## The nine

`packages/game-core/src/skills/catalog/dervish.ts` (C:) and
`skills/statuses/dervish.ts` (S:), `origin/main` `53951fb8ff`, rank-12
values.

| Skill (catalog)                     | What it does, and what reaches the client                                                                                                | Mark                                                    |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Mystic Sweep (C:142)                | melee attack, +10.2, and +10.2 more if she wears any enchantment; one hit, the bonus inside its amount                                   | the reap; edge lit if enchanted                         |
| Banishing Strike (C:1239)           | scythe attack, 50 holy and no weapon damage, doubled on a summoned body; one hit, no damage type                                         | the light crescent; the ray on a summoned body          |
| Aura Slicer (C:1571)                | melee attack, Bleeding 13 s, and Cracked Armor 8.2 s if enchanted; both in the hit's `applied`                                           | the reap; edge lit with `cracked-armor`                 |
| Rending Touch (C:1693)              | touch, 0.75 s; 55 cold; she loses a Dervish enchantment, and if she did the foe loses one and she gains adrenaline (dropped at the wire) | B's grains off her, the taken light off the foe         |
| Imbue Health (C:2118)               | 0.25 s, another ally healed for 41 % of her health, at most 300; one `heal`                                                              | the gift                                                |
| Heart of Fury (C:232, S:94)         | stance, 8 s, attacks 25 % faster                                                                                                         | three teeth, sand                                       |
| Pious Haste (C:433, S:164, S:169)   | stance, 5.8 s; loses a Dervish enchantment; 25 % faster, or 50 % (`pious-haste-run`) if one was lost                                     | the stride, sand; lit for the run; grains at the taking |
| Pious Fury (C:1374, S:595)          | stance, attacks 25 % faster for 4 s, or 8 s if a Dervish enchantment is lost                                                             | two teeth, sand; grains at the taking                   |
| Extend Enchantments (C:2029, S:752) | `skill-effect`, 10 s, spent by the next Dervish enchantment's cast                                                                       | the held light                                          |

## Facts checked on `origin/main` `53951fb8ff`

- **The release is shipped.** `ImpactFrame.casterRemoved`
  (`skill-signatures.ts:396`), `casterRemovedOnly` (`:508`), and
  `paintRelease` and `releaseGrains` in `steel-scythes.ts` (`:646`, `:855`).
  `reapSignature({ release, hairline, strips, ... })` (`:826-947`) is what
  G's three attacks call. It draws the reap whatever the attack's `weapon`
  class, as Pious Assault and Twin Moon Sweep (`melee`) already do.
- **`releasedBy` is not on `OnBodyFrame` yet** (C1's field, #5994).
- **The caster's enchantments are on no frame.** A hit has `enchantments`,
  read from the snapshot (`arena-scene.ts:5515`); `ImpactFrame` has no such
  count for the caster. Aura Slicer needs none: `applied` on the hit is a
  list and holds `cracked-armor` exactly when she was enchanted. Mystic
  Sweep does need one.
- **A hit does not say it is summoned.** `ImpactHit` has no kind.
- **Extend Enchantments is spent at the cast's start, not at the
  enchantment's.** `useOwnSkillModifiers` runs as the cost is paid
  (`simulation.ts:4364`), and `#logSpent` (`:4580`) logs `status-expired` as
  an entry of its own under the enchantment's skill id. The card's "same
  message carries both" is wrong: the enchantment arrives after its cast
  time, and an interrupted cast has still spent the charge. `spentBy` on the
  end frame (`:615`) holds the enchantment's skill id, and is `null` when the
  charge ran out.
- **Pious Fury reads her enchantments before the loss** and applies the
  status first; `endsAt - startedAt` is 4 or 8. Pious Haste loses first, then
  applies the base, then the run over it in one message.
- **Rending Touch's order** is damage, her loss, the foe's loss. The foe is a
  hit through its damage, so `removedEnchantments` counts with no
  `removalHits`.
- **Taking a stance over another logs nothing for the old one.** The
  exclusive category is cleared inside `apply` (`skills/status.ts:3899`) and
  what it removed is dropped; `status-removed` is pushed by the
  `remove-status` effect (`effects.ts:2801`). So `casterRemoved` on Pious
  Haste and Pious Fury is the enchantment alone, and the release needs no
  filter.
- **Imbue Health** is `min(300, 41 % of her Health)`; a heal that did nothing
  sends no event, so the art needs `emptyTarget` to play on a full ally.

## Decisions on the open points

1. **The three attacks.** Mystic Sweep and Aura Slicer are A's reap and bite.
   Enchanted, the crescent's lit edge turns from steel to Holy's light
   `#ffe9b0`; not enchanted, plain steel. Banishing Strike has no weapon
   damage, so its crescent is light: A's path, filled with Holy's light over
   the warm edge `#a87a2a`, no steel, no sand. On a summoned body the
   judgement ray lands on its feet as well, Smiting's own mark, once; the
   crescent keeps it the Dervish's. The crescent is drawn whatever she
   holds: the frame has no weapon, and A's shipped reaps do the same.
2. **B's release without a swing.** The same fourteen grains off her,
   unchanged: at a touch with the land, at a stance as it is taken. Nothing
   worn, no grains: Rending Touch is its cold hit alone, Pious Haste the
   plain stride, Pious Fury the short stance.
3. **The touch that takes from both.** Her grains start at 0, the foe's loss
   at 0.1 s, both done by 0.3 s. The foe's loss is Holy's light going out
   upward off its rim (E's end beat), not A's steel strip and not the Monk's
   wipe, which is help. The adrenaline is accepted as undrawn; the bar's fill
   is its cue.
4. **Imbue Health.** The light comes from her body, not from the sky: a
   wash lights on her for the beat, whether or not she wears a zeal, and goes
   out as motes cross from her chest to the ally's, and the
   answer bloom opens there, sized by `healedFor`. No pour.
5. **The three stances.** Warrior's marks on the renderer's band with the
   sand accent on their edge. Heart of Fury and Pious Fury are teeth, Pious
   Haste a stride. `pious-haste-run` is the same stride with its edge lit in
   Holy's light, not a second mark. Pious Fury's long form is not told on
   the band: the release at its taking already told it.
6. **Extend Enchantments.** A held light at the chest (`paintOver`, on the
   figure), soft, no edge, no slot. The Mesmer's tempo charm sits outside
   the body over its top and has a drawn figure; this is inside and has none. Spent (`spentBy` set), it runs out into the rim, where the wash will
   be, at the cast's start; run out, it fades in place. It never waits for
   the enchantment.
7. **Reads apart and the stack.** § Reads apart and § The stack; rows 10 to 12.
8. **Floors and load.** § Floors, rows 12 and 13. Three Dervishes in Heart
   of Fury, one reaping, one spending the held light, one giving to an ally:
   worn, a glow of four discs and three teeth each; in flight, seven motes,
   a bloom, and a crescent with two more strokes. Nothing lies on the
   ground but Banishing Strike's ray on a summoned body.

## Reads apart

Row 11.

- **Three removals.** Rending Touch's is light going up off the rim;
  Rending Sweep's is a steel sliver peeled with a notch left (B); the
  Monk's is a pane or a smudge rising off a friend. The material names the
  skill.
- **Three heals.** Imbue Health comes in from her, the Monk's from above,
  the Ritualist's from the ground. The direction is the tell, and it
  survives game zoom.
- **Three things kept.** The held light is inside the chest with no shape;
  the Mesmer's Echo (`5273-arcane-tempo-study.md`) is a pink charm with a
  drawn figure outside the body; the Monk's lamp is at the heart side with
  a white middle.
- **The two crescents.** Steel with a gold edge against gold all through.
- **Mystic Sweep and Aura Slicer look alike on purpose**, as do the
  Warrior's Sprint and Rush: the conditions' own cues tell them apart.
- **The Assassin's stances** (board J, #6011) are not drawn yet; J decides
  against these.
- **Facings** (row 12): teeth follow `facing`, strides `moving`, the held
  light neither. **The bar line** (#5883): teeth end at r+6.6; the crescent
  and the grains break for a bar as A and B have them, and the lit edge
  breaks where the crescent does.

## The stack

From the middle out: the held light (to 5.5 u), the wash (r-3.5 to r) with
its tells, the band, the brass ring, the teeth in front and the stride
behind (to r+6.6 and beyond at the back). Two stances never stack. The
Monk's lamp lies over the held light's upper left, smaller and whiter.
Over all of it for 0.3 s goes the reap, whose lit edge is out at the foe.

## Floors

Row 13, on the ground a figure really has: the shadow, no disc. The
crescents and the taken light stand on the warm edge `#a87a2a`, the teeth
and the stride on their iron outline. The light crescent on the heavenly
cream is the worst case, and there its warm inner edge carries it. The held
light is painted over the figure (`paintOver` draws on the band's `marks`,
above the figure), so the figure is its ground on every floor.

## Reduced motion

As E: marks laid whole. The crescent stands whole and fades, the grains
rest where they would end, the taken light stays on the rim and fades. Imbue
Health has no motes: her wash and the ally's bloom together. The held
light, spent or run out, fades in place. Bands, teeth and strides never
moved.

## For the renderer

`apps/web/src/render/skill-signatures.ts` on `53951fb8ff` unless named.

- **Mystic Sweep, Aura Slicer: `impact`**, `reapSignature`
  (`steel-scythes.ts`) with a new payoff, `lit: (frame) => boolean`, that
  draws the crescent's outer edge in light. Aura Slicer: a hit's `applied`
  (`:332`) holds `cracked-armor`. Mystic Sweep: the caster's enchantment
  count above 0 (§ Gaps). Neither sets `release`: nothing is spent.
- **Banishing Strike: `impact`**, the same path with the light fill and no
  bite; on a summoned hit `holyRay` (`holy-strikes.ts:113`) at its feet.
- **Rending Touch: `impact`**. The grains when `casterRemoved` (`:396`) is
  not empty, from `casterFeet` (`:378`), with `releaseGrains`
  (`steel-scythes.ts:646`; `paintRelease` beside it needs exporting); the
  taken light from 0.1 s on a hit whose `removedEnchantments` (`:322`) is
  above 0. `takes` (`:444`) declines when `casterRemoved` is empty: then the
  generic hit is the whole look. No `cast` art. `casterRemovedOnly`
  (`:508`) for a hit that did no damage.
- **Imbue Health: `impact`** with `emptyTarget` (`:484`): the wash at the
  caster, the motes from its chest, the bloom by `healedFor` (`:316`) on the
  hit. If the caster is not seen (`casterFeet` undefined), the bloom alone.
  `casterBounds` (`:456`) is set, so the drawn box runs from her to the ally.
- **The stances: `onBody`**, `steelStance` (`steel-stances.ts:757`) with the
  edge's colour and the number of teeth as parameters; ids `heart-of-fury`,
  `pious-fury`, `pious-haste`, `pious-haste-run`. They read `moving`
  (`:551`), `facing` (`:556`) and `startedAt` (`:560`). `endsAt` is not read.
  The end is the plain fade.
- **Pious Haste, Pious Fury also have `impact`**: the grains alone, on
  `casterRemoved`, with `casterRemovedOnly`; `takes` declines when it is
  empty.
- **Extend Enchantments: `onBody`** on `extend-enchantments`: the glow in
  `paintOver` at the figure's chest, opening over 0.2 s from `startedAt`.
  `end` (`:653`), 0.3 s: `spentBy` (`:615`) set, the light runs out into the
  rim; `null`, it fades in place.

### Gaps, named

- **The caster's enchantment count on `ImpactFrame`**: render-side, read
  from the snapshot as the hits' is (`arena-scene.ts:5515`). Mystic Sweep's
  lit edge. G1 adds it.
- **A summoned flag on `ImpactHit`**: render-side, from the actor's
  creature kind. Banishing Strike's ray. G1 adds it.
- **`releasedBy` on `OnBodyFrame`**: C1's (#5994). Without it a zeal spent
  by Rending Touch or a Pious stance plays E's end beat under the grains.
- **Rending Touch's adrenaline** is dropped at the wire (`wire.ts:482`).
  Accepted: the skill bar shows it. No card asked for.
- **A damage type on the hit** is not needed: the skill id says it.

### Slice cut

Lane `area:render-5`, after F's last slice and C1:

- **G1, the three attacks** (rows 1 to 3): the lit edge, the light crescent,
  the ray, and the two render-side fields.
- **G2, the two touches** (rows 4 and 5): the grains without a swing, the
  taken light, the gift.
- **G3, the three stances and the charge** (rows 6 to 9): the tone and the
  count on the Warrior's marks, the grains at the taking, the held light and
  its two ends. After G2, for the exported release.

## Out of scope

Any `.ts` under `apps/web/src/render`; any catalogue, status or wire
change; the renderer's band, streaks, swing flash and skill arc; E's marks
and payoffs; F's avatars; the Bleeding and Cracked Armor looks; Enchanted
Haste (Wind Prayers board H, #6006).
