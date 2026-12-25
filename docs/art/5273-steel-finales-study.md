# Steel finales study: Motivation board H (WIP, decisions to write up)

Still to do: `scripts/assets/5273-steel-finales-study.mjs` (model: the G
script; Paragon figure with `heldSpear` as in F's script), the png, and this
page in G's headings. Vocab `steel-finale-vocab.mjs` runs; nothing is drawn from it yet.

## Decisions taken

1. Echo look: E's CLOSED arc for all four, with G's gold bead in its middle.
   Bare is not enough: Hasty Refrain's still arc is already closed and bare.
   Not open for Mending Refrain: E reserved the open cut for Leadership, and
   it means "exposed" (armor paid), which Mending Refrain does not. Its bead
   swells instead (G's "pays while worn"), and the pulse runs on `renewedAt`.
2. A finale's fire: G's payoff alone (breath, wipe, glint); the arc does not
   flare; the bead stays, as Song of Purification's. Finale of Restoration's
   fifth fire: the bead goes in (`spentBy` is the finale's id and it owned
   the arc). The other two only run out: plain fade, bead and all.
3. Signet of Synergy: F's clasp, then G's breath on each healed body.
4. "The Power Is Yours!": C's elite order bark; the cup plate on ONE spine (a
   shout), hairline, bead swelling (Energy regeneration = Song of Power's
   swell). "It's Just a Flesh Wound.": elite call, G's wipe once however many
   conditions, C's move plate with hairline, edge lit while moving (as Lead
   the Way!, F). Clean ally: the call alone.
5. Leader's Zeal: F's gathering (always six, no count) then the glint; no
   ally near: nothing. Inspirational Speech: C's plain call turned to the
   ally, no ring or chevron, nothing on the ally.
6. One arc a body, first id sorted over E's six and H's four.

## Renderer facts checked on `9e6738b3f0`

- `BREATH` (`steel-signets.ts:1005`) paints only the FIRST healed hit
  (`frame.hits.find`): Signet of Synergy needs it per hit.
- `energy-gain` on another body is a hit only with `energyGainHits`
  (`combat-feedback.ts:510`), not `energyOnly`. A finale she put on herself
  has bearer == source, so it is `frame.energy` with no hit: it needs
  `energyOnly` too. Purifying Finale needs `removalHits`.
- Leader's Zeal needs neither: `skill-used` targets her, so `onCaster` plays
  it (`playsAtCaster`, `combat-feedback.ts:244`); `takes` on `energy`.
- `commandCall` (`steel-commands.ts:101`) has `emptyTarget`, so the call
  turns to the ally on `skill-used` alone (Speech; Flesh Wound, clean ally).
  It has no elite variant yet: `bark("take", true, GOLD_SPINE)`.
- The ring and chevrons are for `shout`/`chant` types only
  (`shout-marks.ts:72`); a bark needs only `shoutedFrom`, set for any strike.
- Fire vs cast: `commandCall(status)`'s cast test, as `callAndEmbers`
  (`steel-echoes.ts`). At full Health the fifth fire is a lone
  `status-expired`: `takes` declines, `onBody` still plays the bead.
- `ECHOES` (`steel-echoes.ts:69`) is iterated in order: insert H's ids sorted.
- Any end of a chant or shout fires finales, "The Power Is Yours!"'s own
  3.6 s run-out included (`triggers.ts` case "ended"): the load case.
- Paths: `status.ts`, `effects.ts`, `triggers.ts` are in
  `packages/game-core/src/skills/`, `simulation.ts` in `match/`.

Gaps to name: no `adrenaline-gained` on the wire; no ally count on Leader's
Zeal; no event for a refrain's renewal; regeneration has no event.

Slices (`area:render-5`, after 1G3 #5976 and F #5934): 1H1 the four echoes;
1H2 the signet and two shouts; 1H3 the two skills, or folded into 1H2.
