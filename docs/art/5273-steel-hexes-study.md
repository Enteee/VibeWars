# Steel hexes study: Deadly Arts board G, the hexes

WIP for #5965, part of epic #5273. No board, script or vocab yet: this is
the hand-over of what was read and the direction proposed.

## Checked on `origin/main` `a1f723093d`

The card's line numbers have moved:

- `#logFired`: `simulation.ts:7081`; it also moves the body for a step.
- `#pulseStatuses`: `simulation.ts:3222`, logging at `:3239`.
- `#fireSourceApart`: `simulation.ts:3324`; a dead or departed source fires
  nothing.
- `#linkCasterStatuses`: `simulation.ts:5087`. `siphon-speed-haste` is
  `linked`, category `skill-effect`, so it is no hex and no enchantment.
- Enduring Toxin's renewal, in `skills/status.ts` near `:5176`, sets
  `remainingSeconds` back to 5 with no event. The snapshot's end should
  therefore jump by about 5 s, and board E says `renewedAt` moves on a jump
  of 1 s or more (`status-renewals.ts:12,44-50`).

## Proposed, not decided

- **The mark**: E's seep place and charcoal on the foe's lower right rim is
  the shared shape; each hex varies on the stroke, as E's hones do. Elites
  carry the hairline. Seeping Wound stays as it is.
- **The landing**: the mark drawn out over 300 ms, as the seep. Shroud of
  Silence adds D's hand back and F's palm.
- **The steps**: G draws the payoff on the foe and leaves the travel to the
  renderer's cue and Shadow Arts board I.
- **Shameful Fear's pulse**: declined through `takes`, as Seeping Wound's.
- **Enduring Toxin**: E's pulse on `renewedAt`, if the check below holds.
- **Assassin's Promise**: an impact on her, keyed on `energyGained`.
- **Siphon Speed's haste**: a motion stroke on her rim, off E's lower right
  and off Critical Eye's lower left.

## Still to do

1. Read `skill-signatures.ts` (`:296-700`), `status-renewals.ts` and the
   `shadow-stepped` cue in `apps/web/src`: none was read for this draft.
   Confirm `renewedAt` for Enduring Toxin.
2. Settle the eight decisions of the card, the order and the number of marks
   one foe shows, and the marks beside ink and glass.
3. Write `steel-hex-vocab.mjs` on `steel-crit-ward-vocab.mjs`, the board
   script on the pattern of `5273-steel-crit-wards-study.mjs`, and the png.
4. Replace this draft with the study, headings as boards E and F.
