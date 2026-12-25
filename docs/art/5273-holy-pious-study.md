# Holy: the pious: signature study (Dervish, Mysticism board G)

Draft (#6012): the facts, the decisions and the vocabulary
(`scripts/assets/holy-pious-vocab.mjs`). The script, the png and the sections named under "Left to do" are not written yet.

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
   crescent keeps it the Dervish's.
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
6. **Extend Enchantments.** A held light at the chest, soft, no edge, no
   slot. Spent (`spentBy` set), it runs out into the rim, where the wash will
   be, at the cast's start; run out, it fades in place. It never waits for
   the enchantment.

### Gaps, named

- **The caster's enchantment count on `ImpactFrame`**: render-side, read from
  the snapshot as the hits' is. Mystic Sweep's lit edge.
- **A summoned flag on `ImpactHit`**: render-side, from the actor's creature
  kind. Banishing Strike's ray.
- **`releasedBy`**: C1's (#5994).

### Slice cut

Lane `area:render-5`, after F's last slice: G1 the three attacks, G2 Rending
Touch and Imbue Health, G3 the three stances and the charge.

## Left to do

- `scripts/assets/5273-holy-pious-study.mjs` on the scaffold of
  `5273-holy-zeal-study.mjs` (lines 1-330 the helpers, from "layout" the
  output); the png.
- The sections Family language, Beside boards, The nine, Reads apart, The
  stack, Floors, Reduced motion, For the renderer, Out of scope. The held
  light at the chest against the Mesmer's `arcane-tempo` and the Monk's lamp.
