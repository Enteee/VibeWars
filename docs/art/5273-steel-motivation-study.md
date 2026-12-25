# Steel motivation study: Motivation board G, the chants

Part of epic #5273, the Paragon slice. Board G is the first Motivation
board: the eleven Motivation chants (Song of Restoration, Aria of
Restoration, Chorus of Restoration, Ballad of Restoration, Zealous Anthem,
Aria of Zeal, Lyric of Zeal, Energizing Chorus, Lyric of Purification, Song
of Purification, Song of Power). It sits on board D
(`5273-steel-chants-study.md`), which reserved for it the pair, the held
word and the double spine, and beside board E
(`5273-steel-echoes-study.md`). Row 0 is what this board adds to the Steel
family language; rows 1 to 4 are the Restorations (slice 1), rows 5 to 8 the
Zeals and Energizing Chorus (slice 2), rows 9 to 11 the Purifications and
Song of Power (slice 3), then the floors, the reads apart, and the stack
with reduced motion.

![Board G](5273-steel-motivation-study.png)

Built by `scripts/assets/5273-steel-motivation-study.mjs` from
`scripts/assets/steel-motivation-vocab.mjs`, which stacks on
`steel-echo-vocab.mjs` (and through it `steel-chant-vocab.mjs`) and copies
nothing. 1076 px wide, 1.98 MB.

## Family language

**The one idea: a word kept for you.** A Command chant is a word spent on a
foe, a Leadership echo is a word that stays. A Motivation chant is a word
set down beside an ally, who takes it by acting.

1. **The cup** (worn, all eleven): Motivation's shape on D's plate, where
   Command cuts its strike and Leadership sets its spearhead. A filled iron
   bowl, r 2.1 u, open outward, with one gold bead, r 1.15 u, in it. One
   glyph for eleven; the status icon names the chant.
2. **The bead taken** (the end, when the ally does what the chant waits
   for): the bead runs from the cup to the chest with a short gold tail,
   250 ms, and the empty plate goes out behind it. Nothing snaps.
3. **The breath, sung** (Health): the breath of Lion's Comfort, three short
   steel strokes drawn in to the chest from the shield side, with a gold
   line down each. 300 ms.
4. **The glint** (Energy): board A's blue star at the hand and its two motes
   to the chest, unchanged.
5. **The wipe** (a condition lost): one gold-lined steel stroke, 16 u, drawn
   down the body, and one dark iron chip pushed off its foot. 300 ms. The
   blade cleaned.
6. **The swell** (Song of Power only): the bead breathes, 1 to 1.5 and back
   every 2 s, for as long as the song is worn.

The two elites, Song of Restoration and Song of Purification, add C's
hairline on the held word, the pair and the plate's inner edge. No new hex
is mixed. Cost, cast length and amounts size nothing.

## Beside boards

- **Paragon D, the chants**: the held word, the pair and the double spine,
  unchanged. D's break is not used: no Motivation chant ends that way.
- **Paragon E, the echoes**: the spearhead stays Leadership's. The bare echo
  arc is board H's.
- **Paragon A, the spears** and **C, the shouts**: the glint, the plate, the
  hairline, the ring and the chevrons, unchanged.
- **Warrior C, the signets**: the breath. Lion's Comfort's is plain steel
  and the Warrior's own; the gold line says a Paragon sang this one.
- **The Monk** (`5273-holy-healing-study.md`, `5273-holy-party-study.md`)
  and **the Ritualist** (`5273-spirit-heals-study.md`): light that pours,
  ash that rises. Neither has an edge; every mark of G has one.

## The eleven

Numbers at rank 12, from `packages/game-core/src/skills/catalog/paragon.ts`
and `skills/statuses/paragon.ts` on `origin/main` `a1f723093d`
(2026-12-25). All are chants on every ally in earshot, the singer included.

| row | skill                       | cost, cast, recharge | the ally's payoff, and when                  | what the board draws at the answer                                   |
| --- | --------------------------- | -------------------- | -------------------------------------------- | -------------------------------------------------------------------- |
| 1   | Song of Restoration, elite  | 10e, 1 s, 20 s       | +97 Health, its next skill                   | the bead, the breath                                                 |
| 2   | Aria of Restoration         | 10e, 1 s, 10 s       | +78 Health, its next spell                   | the bead, the breath                                                 |
| 3   | Chorus of Restoration       | 4 adr, 1 s, 5 s      | healed for 78, its next shout or chant       | the bead, the breath, beside the new word's own pair or bark         |
| 4   | Ballad of Restoration       | 10e, 1 s, 20 s       | +63 Health, the next damage a foe does it    | the bead, the breath, after the blow                                 |
| 5   | Zealous Anthem              | 10e, 1 s, 10 s       | +7 Energy, its next attack skill             | the bead, the glint                                                  |
| 6   | Aria of Zeal                | 5e, 1 s, 10 s        | +5 Energy, its next spell                    | the bead, the glint                                                  |
| 7   | Lyric of Zeal               | 6 adr, 1 s, 0 s      | +7 Energy, its next signet                   | the bead, the glint                                                  |
| 8   | Energizing Chorus           | 3 adr, 1 s, 0 s      | 6 less Energy on its next shout or chant     | the bead alone, as that word begins                                  |
| 9   | Lyric of Purification       | 5e, 1 s, 10 s        | loses 1 condition, its next signet           | the bead, the wipe                                                   |
| 10  | Song of Purification, elite | 3 adr, 2 s, 0 s      | loses 1 condition, each of its next 5 skills | the wipe each time; the bead on the fifth                            |
| 11  | Song of Power               | 15e, 1 s, 30 s       | +4 Energy regeneration until it uses a skill | nothing is answered: the swell while worn, the plain fade at the end |

Durations: 10 s, but Lyric of Purification and Song of Power 17 s and Song
of Purification 20 s. None of them is drawn. The plan's count holds: these
eleven here, nine on H, twenty in all.

## Decisions on the open points

1. **Motivation's shape: the cup.** E called its diamond "the one new
   silhouette left" among open strokes, and it is the last _solid_ one: a
   second solid would be the spearhead again at the plate's size. The cup is
   not one. It is a vessel in two tones, iron round a gold light, the only
   plate glyph with gold of its own, and the only one a part of which can
   leave. That last is why it is a cup and not a leaf, a hand or a note: it
   says what a Motivation chant is, something kept until you take it, and it
   gives the end its picture. One glyph for eleven: what they wait for and
   what they give differ too finely for 5 u of steel.
2. **The held word: D's, for all eleven.** Two arcs, the second over the
   last third. Song of Purification's grow at half the speed because its
   cast is twice as long; nothing else tells it. The elites carry the
   hairline. Adrenaline against Energy is cut with no tell: what a word
   costs is the singer's business, as in A.
3. **The answer: what is received goes into the body.** The bead goes in
   first, and what it turns into is one of three: the breath, the glint, the
   wipe. They are three shapes in three places (strokes at the shield side,
   a star at the hand, a stroke down the middle), and only the glint is not
   steel and gold. The plate does not snap: D's break is a word spent on a
   foe, and a heal that looks like something breaking is wrong. **Song of
   Purification keeps one bead** through all five answers: the wipe plays
   for each condition taken, the bead goes in on the end. Five lines or a
   count would need a number the snapshot does not carry (§ Gaps, named) and
   would be under a pixel at game zoom.
4. **The two that are not answers.** Song of Power's bead swells, because it
   is the one chant that pays while it is worn. Its end is the plain fade,
   by a skill as by the clock: nothing was waiting, so nothing goes in.
   Energizing Chorus does end with an event under its own id, as the next
   word is paid for, so the bead goes in then: at the start of a chant's
   cast, with the bark for a shout. No glint, since no Energy came in.
5. **The singer among the sung: the same plate.** E's open cut says "this
   rhythm is mine alone"; a song sung to everyone is not. The Paragon's
   cup is full like the rest and waits for its next skill, since a chant
   never answers its own cast. The landing is D's: one ring and one pair at
   `shoutedFrom` however many hear it, and one chevron and one plate a body.
6. **The stack: one plate a body.** The first worn id sorted, over every
   shout and chant of L, C, D, E and G. An answer belongs to its message and
   plays whichever plate shows; only the bead needs the plate, and a chant
   that did not own it ends with no bead.
7. **Floors, load and reduced motion** hold with nothing new: G has no mark
   on the ground but D's pair, and every answer is on one body.

## Reads apart

- **The cup from C's and D's strike and E's spearhead** (row 13, panels 1
  and 2): at 1 px/unit two are a dark fleck on the gold and the cup is a
  dark fleck with a light in it. Close up: strokes, a solid point, a round
  bowl. The eleven from each other: the hairline, then the icon.
- **The breath from the Monk's pour** (row 13, panel 3): the pour is soft
  light, 44 u tall, down from the sky, its width the amount. The breath is
  three edged strokes from the side, no taller than the body, one size for
  63 or 97. **From the Ritualist's mend**: ash and a green core rising off
  the ground.
- **The breath from Lion's Comfort**: the gold line. Close up only; at game
  zoom the bead beside it tells.
- **The three ends** (row 13, panel 4): snapped in two, a word spent on a
  foe; emptied, a word received; faded whole, run out, or Song of Power.
- **The wipe from a Monk's cleanse**: a steel stroke down the body and a
  chip falling, against light lifting something off.
- **Against a Dervish's prayers** (Holy, Q352): light with no outline, worn
  round the body, against a plate of iron on the rim.

## The stack

- **Four chants on one body** (row 14, panel 1): Aria of Restoration's plate
  over Crippling Anthem, Song of Power and Zealous Anthem, with the
  refrain's edge and an echo arc in their own places. A spell takes the
  aria: its bead goes in, the breath plays, and the plate passes to the next
  chant in order. Song of Power ends on the same spell, unseen.
- **Two answers in one beat**: a spell under Aria of Restoration and Aria of
  Zeal gives the breath at the shield side and the glint at the hand. They
  do not touch.
- **Two Paragons over a team of eight** (row 14, panel 2): two rings, two
  pairs, eight plates and six answers in one second, at game zoom.
- **Eight facings** (row 14, panel 3): the plate in L's free run past the
  front, off the top; the breath turns with the body, C's own rule. The
  strokes reach r+9 as they start, so where the shield side is up they
  cross the bar line (r+8) for a moment, as Lion's Comfort's do. The wipe is the
  screen's and never turns.

## Floors

Row 12. On heavenly ground and wet sand the breath's far ends and the chip
are the only new marks off the body, and both carry iron. The gold line is
near wet sand in hue and is held by the iron either side, as D's spine is.
In the hall the chip leans on its steel edge. At sixteen landings a cast and
up to sixteen answers a second nothing adds a ring, a bark or a chevron
beyond D's: an answer is two short beats on the body that earned it.

## Reduced motion

Row 14, panel 4. The held word stands at full size through the cast and the
pair is held, as D. A bead taken is the plain end of a plate. The breath,
the glint and the wipe stand still at one frame for 300 ms. Song of Power's
bead stays at its resting size.

## For the renderer

Checked against `origin/main` `a1f723093d` on 2026-12-25, with 1D and 1E1
merged. Paths are under `apps/web/src/render` and
`packages/game-core/src` (`match/`, `skills/`).

- **The cast** is D's `heldWord(2, elite)` (`steel-chants.ts:123`) for all
  eleven.
- **The landing** is one `CombatMessage` under the chant's id: `cause:
"skill"`, `area`, and a `status-applied` for each ally in earshot, the
  singer included (`resolveTargets` `simulation.ts:6140`, the area
  `:6229-6236`, the entry `:6380-6390`). The pair is D's `chantPair`
  (`steel-chants.ts:153`), painted once at `ImpactFrame.shoutedFrom`.
- **The cast test.** Every answer but Song of Power's (it has none) comes
  back under the chant's own id and runs its impact again, so the pair
  paints only when `casterApplied` holds the status, as Anthem of Guidance's
  and Anthem of Fury's do. A cast always has it. `takes` accepts the cast or
  the payoff its row names below and declines everything else, above all a
  message with only a `status-expired`.
- **The plate** is `onBody` through `wornWord` (`steel-commands.ts:217`,
  `sung: true`) and `RALLY` (`steel-shouts.ts:106`), which grows by the
  eleven ids in sorted place and one `RallyKind`, `cup`. The bead is drawn
  with the glyph; `song-of-power` swells it on the frame's clock.
- **The bead taken** is the plate's `end` in place of D's break: 250 ms,
  when the chant owned the plate (`ownedPlate`) and `spentBy` is as below.
  Otherwise C's fade.

| chant                       | the end's `spentBy`         | the bead | the answer's message, and its field                          |
| --------------------------- | --------------------------- | -------- | ------------------------------------------------------------ |
| Song of Restoration         | the ally's own skill        | any      | a trigger's: source the Paragon, `hit.healed` on the ally    |
| Ballad of Restoration       | the ballad's id             | yes      | a trigger's: source the Paragon, `hit.healed`, the end in it |
| Aria, Chorus of Restoration | the chant's id              | yes      | source the ally, `hit.healed`, the end in it                 |
| the three Zeals             | the chant's id              | yes      | source the ally, `frame.energy`, the end in it               |
| Energizing Chorus           | the chorus's id             | yes      | the end alone: `takes` declines it, `onBody` plays the bead  |
| Lyric of Purification       | the lyric's id              | yes      | source the ally, `hit.removed`, the end in it                |
| Song of Purification        | the song's id, on the fifth | yes      | source the ally, `hit.removed`; the end only in the fifth    |
| Song of Power               | the ally's own skill        | never    | none                                                         |

- **The triggers** (Song, Ballad): `#fireTriggers` (`simulation.ts:6402`,
  `:6606`) logs what `triggers.ts:672-692` returns. The Ballad's
  `endsWhenTriggered` puts its `status-expired` in that message. Song of
  Restoration ends by `endsWhenBearerUsesSkill` instead: a second message
  the same tick, under the ally's skill (`#endOnUseSkill` `:6690`,
  `#logEnded` `:6700`), so its bead keys on any `spentBy`. Song of Power
  ends on the same path and takes no bead.
- **The next-skill chants**: `#useNextSkill` (`simulation.ts:6649-6684`,
  `status.ts:4892`) logs one message per chant through `#logFired`
  (`:7081`), payoff and end together, source the ally. What a skill just put
  on its own user is `spared` (`:6218`), so no chant answers its own cast.
- **Energizing Chorus**: `#useNextSkillRules` (`simulation.ts:4607`, called
  at `:4369` as the ally's skill starts) logs the `status-expired` alone
  under `paragon.energizing-chorus`. The discount has no event.
- **The breath** is `BREATH` (`steel-signets.ts:1005`) at the healed hit's
  `at` and `facing`, with the gold line added for this board.
- **The glint** is `paintGlint` (`steel-blows.ts:463`) on `frame.energy`:
  the ally is the message's caster, so the art needs `energyOnly` and
  `casterBounds: handBounds`, not `energyGained`.
- **The wipe** plays on a hit with `removed`. The message holds nothing else
  that makes a hit, so the art needs `removalHits`.
- **Nothing gained, nothing sent**: a heal at full Health and Energy at full
  Energy push no event (`gainEnergy`, `effects.ts:789`), and a cleanse with
  no condition removes none. The end still comes, so the bead goes in with
  nothing after it. Song of Purification's first four uses with no condition
  make an empty entry, which the wire drops (`game-session/src/wire.ts:493`):
  nothing plays, and the use is still counted.

No wire, game-core or frame field is added.

### Gaps, named

None is filled here.

- **Energizing Chorus's 6 Energy** is on no event. The bead says the chorus
  was used; the amount shows only in the bar.
- **Song of Purification's skills left** (`skillsLeft`) is not in the
  snapshot, so the plate cannot count.
- **A foe's glint is seen**: combat events go to everyone
  (`match-host.ts:1997`), though a foe's Energy is kept out of its snapshot
  (#5806). A Zeal answered by a foe shows its glint, as board A's payoffs
  already do. Not G's to settle.
- **Which skill the plate waits for** is the icon's to say.

### Slice cut

Three slices, lane `area:render-5`, after Leadership F (#5934), one after
the other:

- **1G1, the plate and the Restorations (4)**, rows 1 to 4. The `cup` in
  `RALLY`, the bead taken, the breath with the gold line, the cast test.
- **1G2, the Zeals and Energizing Chorus (4)**, rows 5 to 8. The glint on
  `energyOnly`; the declined end.
- **1G3, the Purifications and Song of Power (3)**, rows 9 to 11. The wipe
  on `removalHits`, the bead kept through four answers, the swell, the end
  with no bead.

An id joins `RALLY` only in the slice that gives it a look: one that paints
nothing would take the plate from one that does.

## Open points

1. **The bead at game zoom** is a pixel or two. If it is lost in the
   browser, grow the bead to 1.4 u before touching the bowl.
2. **The breath and the bead together** run into the chest from two sides
   within 300 ms. If it reads as clutter, start the breath 80 ms after the
   bead; do not drop the bead.
3. **The swell** was 1.3, 0.35 u of radius. It did not read at game zoom, so
   1G3 (#5976) raised it to 1.5.
4. **The wipe and a removed condition's own cue** end in the same frame. The
   cue simply goes; if that looks abrupt, it is the cue's end to soften.

## Out of scope

Any `.ts` under `apps/web/src/render`; board H (the echoes, shouts, signet
and skills); Command's and Leadership's boards; the status icons; catalogue,
status or wire changes. Player docs: none, an art study.
