# Steel remedies study: Paragon board I, the no-attribute signets and chants

WIP (#5980): the design so far. Nothing is rendered, and the script and the
vocab are not written. The wire facts under "To check" are open.

## Facts checked on `origin/main` `9e6738b3f0`

- `paragon.ts` has **85** skills, not 84: by `attributeId` 22 Leadership,
  20 Motivation, 19 Command, 19 Spear Mastery, 5 undefined. So
  7 + 12 + 13 + 6 + 9 + 13 + 11 + 9 + 5 = 85. The spears study's plan
  (`5273-steel-spears-study.md`, § The Paragon board plan) says 84 with 4 on
  I; the card's "84 = ... + 5" does not add up either.
- Boards E, F and C (Warrior) all say `adrenaline-gained` is **dropped** at
  `game-session/src/wire.ts:481-484`; the card says it reaches the client.
- F: "the jaws are any Paragon test's", "the clasp is every Paragon
  signet's (Remedy Signet, board I, too)". F draws a failed test in grey.
- H (#5977, PR #5979, `origin/h5977`): the empty cast plays its cast and
  nothing lands; Synergy is the clasp, then G's breath.

## Direction proposed

1. **The chants wear G's cup**, both of them. The rule: a word kept until
   you act wears the cup, whatever its attribute. The icon names the chant.
2. **Hexbreaker Aria's answer**: the bead taken, then a new mark, **the cut
   link**: a gold-lined steel stroke level across the body and a dark iron
   ring at the chest cut in two, the halves parting, 300 ms. A condition is
   wiped off (G's wipe), a hex is cut. Not the Monk's: Smite Hex shatters a
   violet pane, the Holy wipe is soft light over the shoulder.
3. **Song of Concentration's spend**: the bead alone as the skill starts, as
   Energizing Chorus (also a `nextSkillRule`). No answer mark; a swallowed
   interrupt is a named gap if it sends nothing.
4. **The clasp's payoffs**: the clasp's `lit` spark belongs to the landing,
   so an empty cast has none and the gold line just fades.
   - Aggression: **two notches**, short gold-lined strokes across the shaft
     over the clasp, 300 ms. What it can key on is open (below); Natural
     Temper's dimming from the snapshot's statuses is the precedent.
   - Remedy: G's wipe on her.
   - Cautery (elite hairline on the clasp only): G's wipe, gold, on each
     stripped body; heat on her alone, the clasp's gold line turning to
     `ARROW.flame` when `burning` lands. Heat on an ally would read as
     Burning.

## To check, then write

- Aria: when the hex goes (cast start or end), whose message, whether the
  aria is spent with no hex on the ally.
- Song: when it is spent, what a swallowed interrupt sends, which skill
  types spend it.
- `wire.ts`: adrenaline and `effect-skipped` dropped or not; what an empty
  signet sends; whether an impact plays with no hits.
- Cautery: one message or several, dead and far members, burning at zero.
- `skill-signatures.ts` / `combat-feedback.ts`: `casterRemovedOnly`,
  `removalHits`, `removed` against `removedHexes`, `takes`.
- Then `steel-remedy-vocab.mjs` (on `steel-motivation-vocab.mjs` and
  `steel-leadership-vocab.mjs`: `clasp`, `heldSpear`) and
  `5273-steel-remedies-study.mjs`, modelled on
  `5273-steel-motivation-study.mjs`. Two slices, lane `area:render-5`, after
  #5976: the two chants; the three signets.
