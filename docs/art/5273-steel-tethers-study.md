# Steel tethers study: no attribute, board K, the steps that return, the strips and the two signets

DRAFT (#6013): checked facts and decisions. No vocab, script or png yet.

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
7. **For the renderer**, two changes: `shadow-swapped` sets `stepped`;
   `shadow-stepped-back` does already, from H1. Slices: K1 the seven steps and
   the four tethers; K2 the two strips and the two signets; K3 Mark of
   Instability with the fault, which Wastrel's in K1 needs (or K3 first).
