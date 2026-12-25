# Wind Prayers, board I: the cold and the mending (#5999)

WIP: facts read so far at `c0fd6ebf5b`, and the proposed looks. Not drawn yet.

## Facts for the renderer

- **A life steal is `life-stolen`, counted as the foe's `damage`**, not
  `healthLost` (`signatureStrikeOf`, `combat-feedback.ts`), and a `heal` on
  her. At full Health she gets no heal event. The card says `healthLost`.
- **Dwayna's Touch**: the count is of the enchantments on her
  (`on: "caster"`); a hit's `enchantments` is the target's own, from the
  snapshot, so it must not be used. None on her: no heal, no event.
- **Grenth's Fingers' end** (`transfer-conditions-to-area`, `effects.ts:2658`):
  a `status-removed` on her and a `status-applied` on each nearby foe per
  condition. No foe near, or no condition: nothing moves and no event.
- **Cast against end**: `casterApplied` holds the status id at the cast only.
- **Only Mystic Twister has a `skill.area`**; the others' reach is a splash
  with no area on the message, so a ring is drawn from `casterFeet`.
- **Winds of Disenchantment with nothing to spend** hits nobody: it plays at
  her through `onCaster` (`playsAtCaster`) with `casterRemoved` empty.
- **To confirm**: `onAttackHit` with a `skillId` goes through `applyRiders`
  (`weapon-attack.ts`), so Rending Aura's strip and Grenth's Aura's steal look
  like messages of their own. A strip alone then makes no hit without
  `removalHits`. The card says the strip is on the swing's hit.

## Proposed looks

- **Mending is meltwater**: rime on her melts and clear drops run together and
  rise from the feet, where Holy pours down from above. No facets, no light.
- **The three worn colds** keep H's collar; each gets its own small sign.
- **A cast is a closed ring, an end is straight ribbons** (H's rule).
- **A spell's spend** reuses B's grain ring; the payoff is Water's.
- The adrenaline cost and the doubled Twister have no mark of their own.
