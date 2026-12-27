# Steel remedies study: Paragon board I, the no-attribute signets and chants

Part of epic #5273, the Paragon slice. Board I is the ninth and last Paragon
board: the five skills with no attribute, two chants (Hexbreaker Aria, Song
of Concentration) and three signets (Signet of Aggression, Remedy Signet,
Cautery Signet). It sits on board G (`5273-steel-motivation-study.md`), whose
cup, bead and wipe it wears, and on board F
(`5273-steel-leadership-study.md`), whose clasp is every Paragon signet's.
Row 0 is what this board adds to the Steel family language; rows 1 and 2 are
the chants (slice 1), rows 3 to 5 the signets (slice 2), then the floors, the
reads apart, and the stack with reduced motion.

![Board I](5273-steel-remedies-study.png)

Built by `scripts/assets/5273-steel-remedies-study.mjs` from
`scripts/assets/steel-remedy-vocab.mjs`, which stacks on
`steel-motivation-vocab.mjs` and `steel-leadership-vocab.mjs` and copies
nothing. 1076 px wide, 1.17 MB.

## Family language

**The one idea: a Paragon's remedies are work done with an edge.** A
condition is wiped off, a hex is cut, and the price is heat in the metal.

1. **The cup, for any word kept until you act** (worn, the two chants): G's
   plate and bead, unchanged. The rule is widened from Motivation's to every
   chant that waits for its bearer, whatever its attribute.
2. **The cut link** (a hex lost): a gold-lined steel stroke, 22 u, drawn
   level across the body through a dark iron ring, r 4.6 u, at the chest;
   the ring's halves part up and down and go out. 300 ms.
3. **The notches** (adrenaline gained): two short gold-lined strokes, 8.8 u
   wide, across the spear's shaft under the hand, the upper first. 300 ms.
4. **The hot clasp** (Cautery Signet's price): F's clasp still shut, its
   gold line gone to the renderer's flame from the hand up. 300 ms, on her
   alone.

F's clasp is every signet's cast, unchanged. Cautery Signet, the one elite,
adds L's hairline down the clasp's outer side and nowhere else. No new hex is
mixed. Cost, cast length and amounts size nothing.

## Beside boards

- **Paragon G, the Motivation chants**: the cup, the bead taken, the wipe,
  unchanged. Only the rule for who wears the cup is wider.
- **Paragon F, Leadership**: the clasp, its light on release and the
  standing spear, unchanged.
- **Paragon D, the chants**: the held word, the ring and the pair,
  unchanged. D's break is not used: neither chant is spent on a foe.
- **Paragon E, the echoes**: the crest, the cut plate and the embers stay
  Leadership's.
- **Paragon H, the finales** (#5977, beside this one): Signet of Synergy is
  the same clasp. An empty cast is settled there as here: the cast plays and
  nothing lands.
- **The Ritualist's ash** (`5273-spirit-heals-study.md`, row 10): Cautery
  Signet is drawn on `main` today in that board's language, two flakes
  lifted at every cleared body and a sear charring the caster's chest
  (`CAUTERY_SIGNET`, `spirit-heals.ts:448`, #5619). It was the only one of
  the five with a look. This board redraws it in steel, agreed with the
  architect on #5980, and slice 2 removes the ash one. What the ash got
  right is kept: every cleared body answers at any range, nothing runs
  between them, a clean party shows nothing, and only the caster is hot.
- **The Monk's hexes** (`5273-holy-*-study.md`): a violet pane lifted off in
  soft light. No violet is drawn here.

## The five

From `packages/game-core/src/skills/catalog/paragon.ts` and
`skills/statuses/paragon.ts` on `origin/main` `9e6738b3f0` (2026-12-25). All
values are flat: there is no rank.

| row | skill                 | cost, cast, recharge | what it does, and when                                                                 | what the board draws                                              |
| --- | --------------------- | -------------------- | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| 1   | Hexbreaker Aria       | 8 adr, 2 s, 0 s      | every ally in earshot, 10 s: its next spell takes 1 hex off it                         | the held word, the pair, the cup; then the bead and the cut link  |
| 2   | Song of Concentration | 8 adr, 2 s, 5 s      | every ally in earshot, 10 s: its next skill cannot be interrupted                      | the same landing; then the bead alone, as that skill begins       |
| 3   | Signet of Aggression  | none, 1 s, 5 s       | under a shout or a chant, 2 strikes of adrenaline                                      | the clasp; the two notches                                        |
| 4   | Remedy Signet         | none, 1 s, 4 s       | she loses 1 condition                                                                  | the clasp; the wipe on her                                        |
| 5   | Cautery Signet, elite | none, 2 s, 15 s      | the whole party loses all conditions, at any range; she burns 1 s for each one removed | the clasp with the hairline; a wipe a cleared body; the clasp hot |

**The count, corrected.** The Paragon has **85** skills, not 84: 22
Leadership, 20 Motivation, 19 Command, 19 Spear Mastery and 5 with no
attribute, so 7 + 12 + 13 + 6 + 9 + 13 + 11 + 9 + **5** = 85. The board plan
in `5273-steel-spears-study.md` under-counted this board by one; the next
edit of that study corrects it. All five stay here: nothing moves.

## Decisions on the open points

1. **A chant of no attribute wears the cup.** The cup already says what
   these two are, a word set down beside you that you take by acting. A
   third plate would be a new glyph for no new meaning, and E's reservation
   holds: the crest, the cut and the embers are not used. So the plate tells
   how a chant pays and the status icon names it. The two differ in when
   the bead goes and what follows it: the aria's goes as a spell ends, with
   the cut link; the song's goes as any skill begins, with nothing.
2. **The song's spend does show.** The bead goes in, as Energizing Chorus's
   does. It is worth a beat, because any skill takes the song, a signet or a
   shout too, and a careless one wastes it. No second mark stands on the
   caster while the skill is safe: nobody can act on it but a foe, who is
   told by the renderer's own miss.
3. **The aria's answer is the aria's own.** The hex and the aria end in one
   message under the aria's id, so one art draws both: the bead goes in and
   the link is cut. The hex's own look leaves by its own end underneath. A
   spell with no hex on the ally uses the aria all the same: the bead goes in
   and nothing is cut.
4. **A hex is cut, a condition is wiped.** One steel and one gold line, two
   directions. A condition sits on the body and comes off down it; a hex
   holds the body, so what holds it is cut across.
5. **Aggression's gain is on the spear, not the body.** Adrenaline is the
   weapon's: Leadership's temper wears short notches for its fury, so the
   mark is already the family's. Always two, for two strikes. They sit under
   the hand, because the clasp and the spear's head are over it.
6. **The empty casts: the clasp, and nothing.** Aggression with no shout or
   chant on her, Remedy on a clean body and Cautery over a clean party all
   play F's clasp, light on release, and end. No mark says what was missed.
7. **Cautery: one wipe a body, and heat on her alone.** One stroke however
   many conditions went, all in one beat, near or far. The flames on her
   body are the renderer's Burning. The board adds only the clasp's line
   going hot, which says the fire is her own doing. Heat on a cleared ally
   would read as Burning, so there is none.

## Reads apart

- **The five at game zoom** (row 7, panel 1): the wipe is upright and the
  cut link is level, and the direction is what is left of them at
  1 px/unit. The notches are two flecks under the hand, the clasp one over
  it, the hot clasp the same one in orange.
- **The wipe from the cut link** (row 7, panel 2): one stroke down with a
  chip pushed off its foot; one stroke across with a ring opened by it.
- **The cut link from the Monk's** (row 7, panel 3): a violet pane lifted
  off the shoulder in soft light, against dark iron opened at the chest by
  an edge.
- **The wipe from Assassin's Remedy** (`5273-steel-crit-wards-study.md`):
  that one flares the edge worn on the rim at each cleanse and draws nothing
  on the body. The wipe is on the body and nothing is worn. **From the
  Ritualist's cleanse**: two ash flakes lifted off, against one edged stroke
  down.
- **Cautery's fire from a foe's** (row 7, panel 4): Burning is one cue on
  all three bodies. The hot line on the spear is there for her first 300 ms
  and on nobody else.
- **The two chants from Motivation's eleven**: by the icon, by design.

## The stack

- **Three chants on one body** (row 8, panel 1): one plate a body, the first
  worn id sorted, over every shout and chant. Anthem of Flame's plate shows
  over the aria and the song. A spell still answers the aria and the cut
  plays; only the bead is missing, as it goes with the plate.
- **The clasp three times in a bar**: Remedy, Aggression and Cautery share
  their cast and its light. What lands tells them: down the body, across the
  shaft, the whole party. Cautery's hairline and its slower cast are the
  only early tells, beside the cast bar.
- **Two Cautery Signets in one second over a team of eight** (row 8,
  panel 2): the first takes everything there is, the second only what came
  between. At most a wipe a body and two hot clasps, with no ring, no bark
  and nothing on the ground.
- **A Monk's cleanse on the same body**: light over the shoulder, steel down
  the middle. They share no place.
- **Eight facings** (row 8, panel 3): the clasp and the notches sit on the
  upright spear and go where the hand goes, as F's. The wipe and the cut are
  the screen's and never turn. No mark reaches the bar line (r+8, #5883).

## Floors

Row 6. On heavenly ground only the cut's two ends, the notches and the
chip lie off a body, and all three carry iron. On wet sand the gold is near
the floor in hue and the iron on either side holds it. In the hall the
link's dark iron leans on its steel edge and on the bright stroke through
it. The heaviest second is the one above, two Cautery Signets over eight,
at 300 ms a mark.

## Reduced motion

Row 8, panel 4. The held word stands at full size through the cast and the
pair is held, as D. The clasp is drawn whole with no line growing, as F. A
bead taken is the plain end of a plate. The wipe, the cut link with its
halves half parted, both notches and the hot line each stand still at one frame for 150 ms, the renderer's cap on a held impact (`STILL_FLASH`, `signature-kit.ts:27`).

## For the renderer

Checked against `origin/main` `9e6738b3f0` on 2026-12-25. G's and F's slices
are not merged, so `cup`, the wipe and `clasp` are named here as those slices
will leave them. Paths are under `apps/web/src/render` and
`packages/game-core/src` (`match/`, `skills/`).

| skill                 | cast                    | keys on                                                       | the art needs                              | declines                                       |
| --------------------- | ----------------------- | ------------------------------------------------------------- | ------------------------------------------ | ---------------------------------------------- |
| Hexbreaker Aria       | `heldWord(2, false)`    | the pair: `casterApplied`; the cut: `hit.removedHexes`        | `removalHits`, `hitBounds`                 | a message with only its own expiry             |
| Song of Concentration | `heldWord(2, false)`    | the pair: `casterApplied`                                     | D's own                                    | every message but the cast                     |
| Signet of Aggression  | the clasp               | a shout or chant worn by the caster, from the snapshot        | `casterBounds`                             | nothing; it paints nothing with no word on her |
| Remedy Signet         | the clasp               | `hit.removed` on the caster                                   | `removalHits`, `hitBounds`                 | nothing; it paints nothing on a clean body     |
| Cautery Signet        | the clasp, the hairline | `hit.removed` a body; the heat: `casterApplied` has `burning` | `removalHits`, `hitBounds`, `casterBounds` | nothing; it paints nothing for a clean party   |

- **The chants' landing** is G's: one message under the chant's id with a
  `status-applied` for each ally in earshot, the singer included. The pair
  paints only when `casterApplied` holds the status, because the aria's
  answer comes back under the same id.
- **The plate** is `onBody` through `RALLY` (`steel-shouts.ts:106`), which
  grows by `hexbreaker-aria` and `song-of-concentration` in sorted place
  with G's kind, `cup`. The bead taken is the plate's `end` when the chant
  owned the plate and `spentBy` is the chant's own id; otherwise C's fade.
- **The aria's answer**: `#useNextSkill` (`simulation.ts:6649`), after the
  ally's spell, logs one entry under `paragon.hexbreaker-aria` with the ally
  as its source: the hex's `status-removed`, then the aria's
  `status-expired`. With no hex the expiry is alone. `remove-status` asks
  for hexes only, so `removedHexes` is exact.
- **The song's spend**: `#useNextSkillRules` (`simulation.ts:4607`, called
  at `:4369` as the ally's skill starts, once paid for) logs the
  `status-expired` alone under `paragon.song-of-concentration`. A cancel
  after that does not give it back.
- **Signet of Aggression has no event to key on.** `adrenaline-gained` and
  `effect-skipped` are both dropped at `game-session/src/wire.ts:482-484`,
  so a client gets `skill-used` alone whether the signet paid or not. An
  `adrenalineGained` on `ImpactHit` would therefore stay empty online. The
  slice reads the caster's worn statuses instead, any whose
  `findStatusDefinition(id)?.category` is `shout` or `chant`, where
  `arena-scene.ts` builds the impact's frame (`casterWordSpent`). An echo
  is neither. **The words the signet's own use ends count too**: it pays, then they go in
  the same tick, before the snapshot. They are Lyric of Zeal, Lyric of
  Purification and Song of Purification's fifth (`#useNextSkill`,
  `simulation.ts:6409`), and Song of Restoration and Song of Power
  (`#endOnUseSkill`, `:6410`). Each such end is its own message after the
  signet's, under the signet's id, and `SpentEnds.endedBy` lists it; a run-out
  names no skill (`wire.ts:504`) and is never in it. Do not read the snapshot before instead: a word
  that ran out between the two would draw notches for a signet that paid
  nothing. **Song of Concentration alone pays nothing**: it is a
  `nextSkillRule`, spent as the signet's cast starts, and the signet looks
  for a word when the cast ends (`effects.ts:3417`). Slice 1I2 tests both.
- **The clasp** lights on `released`, F's rule. The payoffs are impacts and
  follow it.
- **The empty casts** need no flag: all three signets are cast on herself, so
  the impact plays at her with no hit (`playsAtCaster`,
  `combat-feedback.ts:244`). Each art's `life` is 0 when it has nothing to
  draw, as the ash Cautery's is now (`costly`, `spirit-heals.ts:269`).
- **Remedy's wipe**: the strip makes a hit of the caster only with
  `removalHits` (`combat-feedback.ts:489`).
- **Cautery's message** is one, holding every party member's
  `status-removed` and then her `status-applied` `burning`. Party is the
  players and party members of her team at any range, no creatures.
  `remove-status` asks for conditions only, so `hit.removed` is exactly the
  conditions and needs no subtraction. With none removed, `apply-status`
  returns before it lands a 0 s status (`effects.ts:2526`).
- **The heat keys on `casterApplied`, not on `hit.burned`**: Infuse
  Condition can move the Burning to a minion, and then she is not on fire
  and her clasp stays gold.
- **The ash goes**: slice 2 removes `CAUTERY_SIGNET`, `CAUTERY` and what only
  it uses from `spirit-heals.ts`, its registration at
  `signatures/paragon.ts:19`, and its rows in `spirit-heals.test.ts`. The
  case at `combat-feedback.test.ts:1784` (three hits, one burned) holds as it
  is and stays.

No wire or game-core field is added. One frame field is: Aggression's, read
from the snapshot as above.

### Slice cut

Two slices, lane `area:render-5`, after Motivation's last board G slice
(#5976) and Leadership F's signets (#5934), one after the other:

- **1I1, the two chants**, rows 1 and 2. Two ids in `RALLY`, the cut link on
  `removalHits`, the bead alone.
- **1I2, the three signets**, rows 3 to 5. The notches and their snapshot
  field, the wipe on her, Cautery in steel with the hot clasp, and the ash
  version removed.

## Gaps

None is filled here.

- **An interrupt the song swallows** does reach the client, as
  `interrupt-missed` (`castInterruptible`, `effects.ts:1277`), but nothing in
  it says that the song was why. It shows as any missed interrupt. Naming
  the cause is a game-core card.
- **Adrenaline gained** is not on the wire. A card that lets
  `adrenaline-gained` through would replace the snapshot test for Aggression
  and would serve board H's Inspirational Speech too.
- **How many conditions Cautery took**, and so how long she burns, is the
  Burning icon's to say. The hot line is the same for 1 s and for 20.
- **A chant that did not own the plate** ends with no bead, as in G.

## Open points

1. **The notches at game zoom** are two flecks a pixel or two thick. Settled in
   the browser (#5990): they read at 8.8 u on the dark hall and on wet sand,
   and are not widened. They lie on the line from the clasp to the hand that
   grips the spear.
2. **The cut link and the bead** play together. Settled in the browser
   (#5989): they start at once, with no delay. The bead runs in over the
   ground at the feet and the cut is up at the chest, so they share no place.
3. **The hot clasp on wet sand** is the nearest to its floor. Settled in the
   browser (#5990): the orange reads there at game zoom, and it keeps its
   300 ms.

## Out of scope

Any `.ts` under `apps/web/src/render`; F's clasp, G's cup, bead and wipe and
D's word beyond wearing them; the Burning cue; the status icons; catalogue,
status or wire changes; the count in the spears study. Player docs: none, an
art study.
