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

## Settled since (write the doc from this)

The vocab and the script are written and the board renders. LEFT: look at
the png (each row, downscaled), fix what reads badly, replace this file with
the real doc (headings as board G's), typecheck/lint/prettier, PR, CI.

- **Aria**: `#useNextSkill` (`simulation.ts:6649`), after the spell, one
  message under the aria's id, source the ally: `status-removed` of the hex
  and the aria's `status-expired`. No hex: the expired alone, so the bead
  alone. The art needs `removalHits`; `removedHexes` is exact.
- **Song**: `#useNextSkillRules` (`:4607`) as the skill starts; the
  `status-expired` alone, under the song's id, as Energizing Chorus. Any
  skill spends it. A swallowed interrupt DOES reach the client, as
  `interrupt-missed` (`effects.ts:2834`, `castInterruptible` `:1277`), but
  nothing in it says the song was why: the named gap.
- **Aggression**: `adrenaline-gained` and `effect-skipped` are dropped at
  `wire.ts:482-484` (the card says they reach the client: wrong). The slice
  reads the caster's worn shout or chant (`findStatusDefinition(id)
.category`) from the snapshot, beside `casterDown` in
  `strikeInSnapshot` (`combat-feedback.ts`). It must look at the snapshot
  before the message too: a chant kept for the next skill or signet (Lyric
  of Zeal) is spent by this very signet in the same tick. The cleaner way is
  a game-core card that lets `adrenaline-gained` on the wire; board H's
  Inspirational Speech wants it too.
- **Notches** sit under the hand, not over the clasp: the spear's head is
  there.
- **The clasp lights on release always**, F's rule unchanged (this replaces
  "Direction proposed" 4). An empty cast is the clasp and then nothing: the
  art accepts the message and paints nothing, as `costly(seared, ...)` does,
  for a `takes` that declines leaves it to the generic marks.
- **Remedy**: `removalHits`, a hit on her with `removed`.
- **Cautery is already drawn on main**, in the Ritualist's ash:
  `CAUTERY_SIGNET` (`spirit-heals.ts`, #5619, `signatures/paragon.ts`;
  `5273-spirit-heals-study.md` row 10). Proposed: this board redraws it in
  steel and the signet slice removes the ash one (its `sear` and tests too).
  The architect was told on Telegram and has not answered yet.
- **Cautery's wire**: `remove-status` asks for conditions only, so
  `hit.removed` is exactly the conditions (the card's "imprecision" does not
  arise). Party is players and party members on her team, no creatures, any
  range, so `hitBounds`. Zero removed: `apply-status` returns before
  landing (`effects.ts:2526`), so no Burning. Heat keys on
  `frame.casterApplied` holding `burning`, not `hit.burned`: Infuse
  Condition can move the Burning to a minion.
- The notches and the hot clasp are drawn at `frame.caster` and need
  `casterBounds`.
