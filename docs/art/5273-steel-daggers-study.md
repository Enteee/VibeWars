# Steel daggers study: Dagger Mastery board A, the chain

Study for #5273's Assassin slice, board A: the thirteen Dagger Mastery
attacks that open a chain or answer an opening. It is the first Assassin
board, so it sets the Assassin's family language inside the Steel family
and the plan for boards B to K. It is a study: a doc, a board and the
script that regenerates both; nothing here is in the game yet
(`apps/web/src/render/signatures/assassin.ts` is an empty table).

- Board: `5273-steel-daggers-study.png` (1076 x 7450, 2057 KB), drawn by
  `scripts/assets/5273-steel-daggers-study.mjs` at 2 px/unit (bodies
  28 px), with close-ups at 2.6x and game-zoom panels at 1 px/unit.
- Kit: `scripts/assets/steel-dagger-vocab.mjs`, stacked on the Warrior's
  whole kit through `steel-slash-vocab.mjs` (A's edge, bite, parry, glint
  and speed; D's opener and cues; E's crit and breaker; H's slash and
  vein; I's twin pass). It adds only what the dagger needs and changes
  nothing it borrows.
- Skills: `packages/game-core/src/skills/catalog/assassin.ts`, line
  numbers from `origin/main` `4d081cbd52`, verified at `17561106f5`.

The epic's Steel line is "white steel, motion blur, … assassin shadow".
Board A takes the three words literally: the steel is A's; the blur is
the thrust's; the shadow is the one accent, and it is the blade's own
cast shadow and nothing else.

## Family language

The Assassin does not hit harder than a Warrior. She hits in sequence.
The family's job is that **a lead reads as an opening and an off-hand
reads as the answer to it**, at game zoom and from real events, and that
a plain dagger stab reads as neither. Each attack has four beats: the
wind-up is the renderer's pose; the thrust is ours; the land is the
opening or the answer; the payoff is one of the earlier boards' marks, or
nothing.

- **The thrust** (every land). The dagger at full stretch, 9 u (half of
  A's sword), its tip at the landing and its hilt 9 u back along the line
  from the hand: iron outline 3 u, steel core 1.7 u, A's lit edge line
  along its back, a 4.4 u guard. Three blur strokes in `STEEL.motion`
  trail the hilt, 12 u, 8.5 u and 8.5 u, fading with the strike. Under
  it **the shadow**: the blade and its travel from the hand to the
  landing, dropped 2.8 u down the screen and squashed to half height,
  filled hard-edged and unlit in the figure's own cloth `#24262e`
  (`ASSASSIN_TONES`), with a 0.45 u rim in A's edge `#eef3f9`. The thrust
  is not A's fan from the shoulder and not H's long level slash: it is
  short, straight, and points in.
- **The main hand and the off hand.** A lead thrusts from A's `hand`
  (r+1, 0.55 rad right of the line, the high side on screen) and an
  off-hand from A's `offHand` (0.75 rad left, the low side). The role is
  the skill's, `getSkill(id).attack.chain.role`, catalog data and the
  same on every client. The renderer's pose alternates hands by hit
  count (`attack-clock.ts:132-139`), so a lead may well be stabbed with
  the left hand while our thrust comes from the right; § Decisions, 4.
- **The landing.** A's chest point: r-3 in from the near rim on the
  caster's side, 3 u up. It is turned toward the flank on the hand's
  side in 0.1 rad steps, at most 2 rad, until it lies in no body's bar
  band. The same point for the lead and the answer, since both start
  from the line between the bodies: an answer lands where a lead opened,
  with nothing on the frame needed to say so.
- **The opening** (a lead's land). A notch cut in the foe's rim at the
  landing, 5.4 u wide at the mouth and 4.8 u deep, filled with the
  shadow's charcoal and its two lips lit in A's edge, beside the
  renderer's gold star. Nothing is left in it: a dagger never stays in
  the body. It is a still for the strike's life (400 ms, then B's 300 ms
  fade) and is never held, because the frame does not say the mark is
  still open.
- **The answer** (an off-hand's land). The same notch, redrawn from this
  hit alone, and a steel latch 8.4 u long laid level across its mouth,
  iron-edged with the lit line: the off-hand closes what its own hit
  proves was open. It is drawn wholly at this hit. No line, fade or
  timing points back to the lead's message.
- **The dual** (board B). Named here as the third step and drawn once as
  a plain reference: both thrusts at once meeting at one landing, the
  star, no notch and no latch. It is not I's twin-pass X, which is two
  strokes of one sword crossing on the body.
- **The spokes** (Jungle Strike). The shadow thrown wide: a flat charcoal
  spoke, 6 u at the foe and 3 u at the neighbour, rimmed, from the foe's
  feet to each neighbour the frame lists as a hit, a small gold star
  where each arrives. Ground art, under the bodies.
- **The elite hairline.** Temple Strike, the board's one elite, lays A's
  gold along the blade's back and the latch. Never the only read.

**Which hand is the read.** At game zoom the per-skill read is at body
scale: the side the thrust comes from, the dark streak under it, and the
latch. The notch alone is 5 px and is the second read. Nothing per skill
is smaller than that: the bar names the skill.

**The shadow holds four lines.** Not Dark's: no violet-black, no smoke
curling, no tendril or drip (`dark-strikes.ts:349`). Not Arcane's: no
mirrored echo, no glass or prism edge, the obvious risk for a "shadow
double". Not red, though the figure's lining `#521c24` and the belt
`0xc03040` are. One accent in one place: under the blade, and on
Jungle's spokes, which are the same shadow thrown. Nothing new is mixed:
the charcoal is the figure's cloth, the rim is A's edge.

**No stamp.** The dagger's weight is speed, not mass. A's stamp at the
feet and A's edge fan are not used on any dagger.

## Beside boards A to P

- **Warrior A** (`5273-steel-blows-study.md`): the edge fan sweeps over
  the foe from the shoulder; the thrust ends at the rim. The bite's
  chevron is a blow's; the opening is a notch. A's parry and glint are
  borrowed unchanged.
- **Warrior D, E** (`5273-steel-bleeds-study.md`,
  `5273-steel-sweeps-study.md`): D's opener (the pried wound) is Golden
  Fang's Deep Wound and must not be confused with the opening (row 15);
  E's crit flash and breaker are borrowed unchanged.
- **Warrior H, I** (`5273-steel-swords-study.md`,
  `5273-steel-slashes-study.md`): the slash is long, level and through
  the near rim; the thrust is 9 u and points in. H's vein is a sword's
  line and is not Jagged Strike's; I's twin pass is not the dual.
- **Warrior K, M** (`5273-steel-footing-study.md`,
  `5273-steel-brawl-study.md`): K's bar band is measured here for every
  body as #5652's `overBand` (over the r+8 line, r+8 either side, open
  upward); M's feint (the parry alone) is
  the third amount of steel on Disrupting Stab's cross (row 6).
- **Ranger A** (`5273-steel-arrows-study.md`): the model for a second
  Steel profession. The fletch is on the vanes and nowhere else; the
  shadow is under the blade and nowhere else. The arrow's shaft stands in
  the body and its smear trails the head over distance; the dagger never
  stays in and its blur lies along the blade at the hand.
- **Ranger B, N, M**: B's daze stars are not taken for Temple Strike
  (row 13); N's pet strikes and M's pounces are tawny on the foe, melee
  Steel that is no Warrior's, and share nothing with the thrust.
- **Necromancer's Dark and Mesmer's Arcane**: the accent's two risks,
  row 15.

## The thirteen

Values at rank 12 (`atTwelve`). "Fields" are what the look keys on; a
field the frame lacks is in § For the renderer, named and cut.

| Skill (catalog)                     | Role, cost, time         | Fields                                                               | Look                                                                                               |
| ----------------------------------- | ------------------------ | -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Jagged Strike (`:6-55`)             | lead; 5e, 1/2 s, 2 s     | struck hit; `applied` holds `bleeding` (`combat-feedback.ts:501`)    | thrust, opening; the renderer's drop falls beside the notch                                        |
| Leaping Mantis Sting (`:639-697`)   | lead; 5e, 1/2 s, 8 s     | struck hit; `applied` holds `crippled` iff the foe was moving        | thrust, opening; the renderer's dust when `crippled`                                               |
| Golden Lotus Strike (`:1662-1715`)  | lead; 5e, 0 s, 5 s       | struck hit; the frame's `energy` iff enchanted                       | thrust, opening; A's glint at the hand on `energy`                                                 |
| Black Mantis Thrust (`:1994-2051`)  | lead; 5e, 1 s, 6 s       | struck hit; `applied` holds `crippled` iff the foe was hexed         | the 1 s wind-up is the renderer's pose; then as Leaping Mantis                                     |
| Golden Fox Strike (`:2109-2152`)    | lead; 5e, 0 s, 4 s       | struck hit                                                           | thrust, opening; unblockable has no tell (cut)                                                     |
| Disrupting Stab (`:2354-2401`)      | lead; 5e, 0 s, 10 s      | struck hit; `interrupted` (`:415-417`); the lock layer's disable     | thrust, opening, A's parry on `interrupted`                                                        |
| Desperate Strike (`:2633-2676`)     | lead; 5e, 0 s, 6 s       | struck hit                                                           | thrust, opening; the health bonus has no tell (cut)                                                |
| Fox Fangs (`:114-157`)              | off-hand; 5e, 1/2 s, 6 s | struck hit (proof of the lead mark)                                  | off-hand thrust, answer; unblockable cut                                                           |
| Wild Strike (`:159-202`)            | off-hand; 5e, 0 s, 6 s   | struck hit; `removedIds` holds the stance (`:468`)                   | off-hand thrust, answer, E's breaker                                                               |
| Jungle Strike (`:699-776`)          | off-hand; 5e, 1/2 s, 6 s | targeted hit `damage` counts 2; adjacent hits `damage` 1, untargeted | off-hand thrust, answer, the spokes to each listed hit                                             |
| Golden Fang Strike (`:2154-2209`)   | off-hand; 5e, 0 s, 4 s   | struck hit; `applied` holds `deep-wound`                             | off-hand thrust, answer, D's opener                                                                |
| Lotus Strike (`:2211-2258`)         | off-hand; 10e, 0 s, 12 s | struck hit; the frame's `energy`                                     | off-hand thrust, answer, A's glint                                                                 |
| Temple Strike (`:2403-2461`, elite) | off-hand; 15e, 0 s, 20 s | struck hit; `applied` holds `dazed`, `blind`; `interrupted` on spell | off-hand thrust and answer with the gold hairline; A's parry on `interrupted`; the renderer's cues |

Rows 1 to 7 are the leads and rows 8 to 13 the off-hands, each with
the land, the payoff, the case left and a game-zoom or close-up panel.
Four stack scenes live in skill rows: the blocked lead (row 5), two
Assassins on one foe (row 7), the broken chain and the guard-beat bug
(row 8), the elite answer beside the bar (row 13).

## Decisions on the open points

1. **The answer without its lead: as recommended.** The off-hand's look
   claims only what its own hit proves, that a lead mark was there, and
   is drawn wholly at this hit: the off-hand thrust and the notch
   latched. Never a line to, a fade from or a timing on the lead's
   message. The alternative, a plain thrust with the role only in the
   hand, was drawn (row 0, panel 2 is what it would leave) and is too
   little: at game zoom the hand alone is a 15 u offset.
2. **A standing "open" mark on the foe: none.** The opening is a still
   for its strike's life. A mark on the snapshot is a server field; it is
   named in § For the renderer as the developer's card if the operator
   ever wants it, and not added.
3. **A broken chain: nothing of ours.** No `emptyTarget` on any board-A
   skill. The renderer's orange arc, the word and the combat log carry
   it (row 8). The guard-beat bug is named for a separate card.
4. **Which hand: the role, not the pose.** Leads from A's `hand`, answers
   from A's `offHand`, both derived from `casterFeet` toward the hit. When
   the pose happens to stab with the other hand (a lead on an even hit
   count), the figure's near dagger and our thrust disagree for 120 ms
   of swing flash. It does not jar: the pose's daggers are 9 u sticks at
   the hip and our thrust is between the bodies; the eye takes the
   thrust. The study holds the side as the read and does not read the
   pose's hand, which is not on the frame.
5. **Weight: no stamp.** No stamp and no edge fan on any dagger. The
   thrust and its shadow are the whole stroke.
6. **The shadow accent: as recommended, drawn.** The blade's own cast
   shadow, hard-edged, unlit, charcoal `#24262e`, 0.45 u rim in A's edge;
   row 15 holds it beside Dark's smoke and Arcane's echo and row 17 on
   all four floors. Proposed hex: none new. The charcoal is
   `ASSASSIN_TONES` cloth and the rim is `STEEL.edge`.
7. **Borrowed payoffs: as recommended**, with one addition. A's parry for
   Disrupting Stab and Temple Strike's spell; A's glint for Golden Lotus
   and Lotus Strike; D's opener for Golden Fang; E's breaker for Wild
   Strike; E's crit flash on `critical`; the renderer's drop for Jagged
   Strike's Bleeding, from the notch; the renderer's dust for the two
   Mantis attacks' Crippled, the notch where it is (not dropped low: the
   landing's place is the band rule's, § Floors); the renderer's cues
   alone for Temple Strike's Dazed and Blind, not Ranger B's stars (row
   13). The addition is Jungle Strike's spokes, the family's shadow
   thrown to each splash hit, because a count of 2 and extra hits are
   real events and the splash needs a read of its own apart from E's fan
   and Ranger C's splinter (row 10).
8. **Cuts: as recommended.** Desperate Strike's bonus, Golden Fox's
   conditional unblockable, Fox Fangs' and Wild Strike's unblockable:
   each with no tell. The 1 s wind-up of Black Mantis Thrust gets no cast
   art either (row 4): one lead announcing itself when six cannot would
   break the family's read at the land.
9. **The board plan: confirmed as proposed**, § The Assassin board plan.
   Nothing moves into A.

## Reads apart

- **A lead, an off-hand, a plain stab** (row 0, panel 3): the thrust
  from the high side with a notch; from the low side with the latch;
  nothing but the renderer's arc and star.
- **Disrupting Stab, Disarm, the feint** (row 6): a thrust with the
  parry; A's edge fan with the parry; the parry alone.
- **Jagged Strike, Sever Artery** (row 14): a short thrust with the
  notch and the renderer's drop; H's long level slash with the vein.
- **Wild Strike, Whirling Axe** (row 9): a thrust with E's breaker; A's
  fan, bite and stamp with the same breaker.
- **Jungle's spokes, E's fan, Ranger C's splinter** (row 10): flat dark
  spokes; lit steel sweeping low; a shaft.
- **Temple Strike, Skull Crack, Ranger B's daze** (row 13): the renderer's
  two sparks over an elite answer; A's elite edge with the bite at the
  head; three stars from the hand to the head.
- **The dual, I's twin pass** (row 14): two blades converging from two
  hands; two strokes of one sword crossing on the body.
- **The shadow, Dark's smoke, Arcane's echo** (row 15): a hard-edged
  charcoal silhouette under steel; violet smoke with a lit rim; a lilac
  pane with a prism edge.
- **The opening, D's opener** (row 15): a clean notch with nothing in it;
  a pried wound with three drops. On Golden Fang both appear together
  (row 11) and still read as two things.
- **The thrust, Ranger A's strike** (row 14): nothing stands in the body
  and the blur is at the hand.

## The stack

Row 16, and the three scenes folded into skill rows:

- **A lead then an answer on one foe** (row 16): two messages, two
  complete looks, nothing joining them. The lead's look at the time of
  the answer is whatever is left of the earlier message's fade.
- **The off-hand on a foe with no mark** (row 8): `attack-out-of-sequence`
  on the wire, no hit, nothing of ours. The renderer's arc still plays
  (`swingFlashFor` takes the missed event's target) and the word.
- **Two Assassins on one foe** (row 7): two notches, each at its
  attacker's landing. Marks are per attacker per foe (`chain.ts:6-8`).
- **A blocked lead** (row 5): `attack-blocked` with no damage, and no
  hit: `signatureStrikeOf` sets `blocked` only on a body that already
  has a hit (`combat-feedback.ts:488-495`, #5499). Nothing of ours; the
  renderer's float carries it. The chain did not open (`markChain` runs
  on a hit only, `weapon-attack.ts:1780`).
- **Jungle on a Crippled foe with two neighbours, beside a sound foe**
  (row 10): the spokes against the answer alone.
- **Wild Strike on a foe in a stance** (row 9): the breaker off the
  renderer's ring.
- **Temple Strike on a caster and on a swordsman** (row 13):
  `interrupted` and the parry only on the caster.
- **A critical lead** (row 1): E's crit flash at the landing.
- **The elite answer beside the foe's bar, every r+8 dashed** (row 13).
- **A foe due north, the Assassin north, neighbours all round** (row 16):
  § Floors.

## Floors

Row 17: the lead, the answer and the dual on the four shipped floors. On
heavenly ground the blade reads by its iron edge and the shadow by its
own dark; the rim is lost in the pale floor and is not needed. On wet
sand both read. On the Training Ground's grass the charcoal is darker
than the floor by a little and the steel rim carries the outline, as the
dark-decal rule asks. On the hall the charcoal is within a step of the
floor and the 0.45 u rim is the shadow; the notch stays dark inside the
lit body and reads by its lips.

**The bar band.** Nothing of ours lies over any body's r+8 line within
its column, measured as #5652's `overBand` (`steel-vocab.ts`): the line
at r+8, the column r+8 either side, open upward, for the Assassin, the
foe and every neighbour (`others`). K's bounded box, r+8 up 16 u, was
what the first draft measured; QA proved it wrong on #5652, since the
health bar itself sits some 56 to 60 u over the feet, above that box.
Three rules carry it, in order:

1. the landing turns about the foe's centre in 0.1 rad steps, the
   shorter way round of the two, at most 2.2 rad either way (the
   renderer's `clearingTurn` cap), until it lies over no line; when
   neither way clears, the band wins and nothing of ours is drawn;
2. the blade turns about the landing toward the landing's inward normal,
   so its hilt stays outside the foe on that flank, in 0.1 rad steps (the
   chop's rule from #5549), until blade and blur are clear;
3. what would still enter a band is cut: the blade, the blur and the
   shadow each stop at the band's edge.

The script measures the lead over 360 facings of the pair at 39 u:

| Facings at 39 u             | Share |
| --------------------------- | ----- |
| landing turned              | 18.3% |
| blade swung                 | 29.7% |
| blade cut by a band         | 3.6%  |
| blade gone, the notch alone | 3.1%  |
| nothing of ours             | 10.3% |

The 10.3% is the foe within 19° of due north: it stands wholly over the
Assassin's own line inside her column, and no turn of a landing on a
body r wide gets out of a column r+8 wide (row 16, panel 1, left). The
lead is then the renderer's alone: the swing flash, the orange arc, the
float and the gold star carry the hit, and the lit off-hands in the
skill bar carry the opening, as #5652 leaves the sword's edge out where
no swing clears. Past 19° the landing turns the shorter way to the far
flank, out of the column, and the blade swings about it (right). With
the Assassin north of the foe (panel 2) the landing sits at the foe's
top, 14 u above its centre and 8 u under its line, and nothing turns.

## Reduced motion

Row 18: one frame held 300 ms, no travel of ours, no shake. The thrust
is a still at full length with the blur as still strokes; the opening,
the latch, the dual and the spokes are drawn at once at full size. The
300 ms fade in and out is the only motion, as the existing looks do.
The renderer's floats keep their own rule.

## For the renderer

Hooks per skill id, from what `signatureStrikeOf`
(`combat-feedback.ts:321`) already builds. No wire field, no game-core
change. Every art that draws at the hand sets `casterBounds`
(`skill-signatures.ts:443`, #5403); Jungle sets `hitBounds` for the spokes (`:464`, issue 5486).

- **How the chain is modelled, confirmed.** A lead that hits sets the
  attacker's mark on that foe to `lead` for 15 s (`markChain`,
  `chain.ts:34-39`, from `weapon-attack.ts:1780`); an off-hand that hits
  replaces it. `chainAllows` (`chain.ts:28-31`) tests `follows` against
  the mark as the blow resolves. Only a landed chain attack, a
  `chain-mark` effect, expiry or a death changes a mark.
- **What reaches the client, confirmed.** An out-of-sequence blow pushes
  `attack-missed` with `reason: "out-of-sequence"` (`weapon-attack.ts:1694`),
  carried as `attack-out-of-sequence` (`wire.ts:464`) and turned back on
  the client (`wire.ts:581-582`). Nothing else of the chain is sent: no
  mark, role or `follows` on any event, `ImpactHit` or `ImpactFrame`.
- **Whose body, what radius.** `ImpactHit` carries `at`, `tall` and
  `facing`, no radius and no id (`skill-signatures.ts:295`). Every hit of
  these thirteen is a foe at `ACTOR_RADIUS`; the Assassin's own body is
  never a hit here. The hand is `ImpactFrame.caster`, one point; the
  off-hand side is geometry from `casterFeet` toward the hit, as
  `offHand` in `steel-study-vocab.mjs` does. A render-only derivation,
  not a field.
- **The role**: `getSkill(skillId).attack.chain.role`, a per-skill
  constant. Leads draw the main-hand thrust and the opening; off-hands
  the off-hand thrust and the answer.
- **The band**: the landing, the blade's turn and the cut as § Floors,
  against every body in the frame (`hits` and `casterFeet`; neighbours
  are not on an impact frame and the renderer tests the bodies it has).
- **`assassin.jagged-strike`**, **`leaping-mantis-sting`**,
  **`golden-fox-strike`**, **`desperate-strike`**: `impact`: for the
  struck hit (`damage` > 0), the thrust from `caster` and the opening at
  the landing, 400 ms from `ImpactFrame.age` then the fade; on
  `critical`, E's crit flash at the landing. The cues (`bleeding`,
  `crippled`) are the renderer's. A blocked blow is no hit
  (§ Gaps).
- **`assassin.golden-lotus-strike`**: as above, and A's glint at `caster`
  when the frame's `energy` is set.
- **`assassin.black-mantis-thrust`**: as above. No `cast` hook.
- **`assassin.disrupting-stab`**: as above, and A's parry at the foe's
  hand when the hit is `interrupted`. The disable is the lock layer's.
- **`assassin.fox-fangs`**, **`golden-fang-strike`**, **`lotus-strike`**:
  `impact`: for the struck hit, the off-hand thrust and the answer; on
  `applied` holding `deep-wound`, D's opener at the landing; on `energy`,
  A's glint. No `emptyTarget`: an out-of-sequence miss makes no hit and
  plays nothing.
- **`assassin.wild-strike`**: as above, and E's breaker on `removedIds`
  holding a stance, through `heldStance` (`steel-sweeps.ts:222`, called at `:242`).
- **`assassin.jungle-strike`**: as above; when the targeted hit's
  `damage` counts 2, the spokes from the targeted hit's `at` to every
  other hit's `at` and a small star at each. `hitBounds` round every hit.
  The spokes are ground art: paint them under the bodies.
- **`assassin.temple-strike`**: as above with the elite hairline on the
  blade and the latch; A's parry when `interrupted`; the cues are the
  renderer's.
- **Timing**: the thrust and its land 400 ms, then the fade to 0.7 s;
  the blur fades over the 400 ms; the spokes with the answer.
- **Nothing reaches r+8**: the thrust's tip is at r-3 in and 3 u up; the
  notch's mouth at the rim; the latch 4.2 u either side of it; the blur
  behind the hilt; the spokes between feet and rim; the shadow 2.8 u
  below the blade. Each is turned or cut by the band rules before it is
  painted.

### Gaps, named

Each needs data the client lacks. None is added; each is cut or is a
developer's card.

- **Which lead opened the chain, when and where**: only by pairing
  messages in time. Never.
- **Whether the foe is open now, and for how long**: the mark is on the
  server (`Combatant.chainMarks`, `CHAIN_MARK_SECONDS` 15). A standing
  "open" mark would need it on the snapshot or a chain event: the
  developer's card, if ever wanted. Not this study's; the opening is a
  still.
- **The hand the pose used**: not on the frame. The role is the read.
- **Unblockable** (Fox Fangs, Wild Strike, Golden Fox): no field. Cut.
- **A blocked lead** (row 5): `attack-blocked` carries no damage, and
  `signatureStrikeOf` sets `blocked` only on a body that already has a
  hit, never making one (`combat-feedback.ts:488-495`, #5499). No
  `ImpactHit` reaches the frame: nothing of ours; the renderer's float
  carries it. Cut.
- **"Moving", "hexed", "enchanted"**: read only through `crippled` in
  `applied` and the frame's `energy`. Never from the snapshot.
- **Desperate Strike's health test**: a snapshot read and a client game
  test. Cut.
- **The guard beat on a broken chain**: `GuardBeats.add` records every
  `attack-missed` as `missed` with no look at `reason`
  (`guard-beats.ts:41-42`), so a foe under a guard flares it when the
  off-hand failed for want of a lead. A one-line developer card: skip
  `reason === "out-of-sequence"`. Render-only, no wire. Not fixed here.
- **Jungle's neighbours' bands**: an impact frame carries its hits and
  the caster; a neighbour that was not hit is not on it. The band test
  covers the bodies the frame has, which for Jungle is every body the
  spokes reach.

### Slice cut

- **A1, the leads** (rows 1 to 7): Jagged Strike, Leaping Mantis Sting,
  Golden Lotus Strike, Black Mantis Thrust, Golden Fox Strike, Disrupting
  Stab, Desperate Strike. One `impact` per skill id: the dagger, the
  thrust from the main hand, the opening, the shadow, the band rules,
  and the borrowed parry, glint and crit, in a new `steel-daggers.ts`.
  Everything it keys on (`damage`, `critical`, `interrupted`, `energy`,
  `caster`, `casterFeet`) is on `ImpactFrame` today.
- **A2, the answers** (rows 8 to 13): Fox Fangs, Wild Strike, Jungle
  Strike, Golden Fang Strike, Lotus Strike, Temple Strike. The off-hand
  thrust, the answer, E's breaker, D's opener, Jungle's count, spokes
  and `hitBounds`, Temple's elite. After A1.

## The Assassin board plan

Confirmed as the issue proposed, by `attributeId`, then `type`,
`attack.chain` and effect kinds; 110 = 13 + 8 + 7 + 8 + 9 + 9 + 11 + 9 +
12 + 12 + 12. Nothing moves into A.

- **Dagger Mastery (28)**: **A, the chain (13)**, this board; **B, the
  duals (8)**, every DM attack with `chain.role: "dual"` plus Fox's
  Promise and Flashing Blades; **C, the off-hands out of order (7)**,
  every DM off-hand whose `follows` is not `"lead"`.
- **Critical Strikes (17)**: **D, the crit attacks and touches (8)**;
  **E, the crit enchantments (9)**.
- **Deadly Arts (29)**: **F, the thrown daggers and the palms (9)**;
  **G, the hexes (11)**; **H, the stepping hexes and the signets (9)**.
- **Shadow Arts (24)**: **I, the steps and the shadow hexes (12)**; **J,
  the stances and the Ways (12)**.
- **No attribute (12)**: **K**.

What later boards take from A: the thrust and the shadow for every
dagger attack (B, C, D); the opening and the answer for the skills that
place or read a chain mark (C; D's Palm Strike; F's Dancing Daggers,
Iron Palm, Mantis Touch, Impale, Entangling Asp; H's Signet of Deadly
Corruption and Way of the Empty Palm; I's Blinding Powder; K's Assault
Enchantments). B names the dual on A's reference and draws it. D's leads, Black Lotus
Strike and Unsuspecting Strike, take A's lead whole; D's duals, Twisting
Fangs, Critical Strike and Shattering Assault, and F's Vampiric Assault,
a dagger dual, take B's.

## Out of scope

- Boards B to K and their slices. The plan above is confirmed, not
  drawn.
- The renderer's own pieces: the dual-dagger figure, the weapon pose and
  its alternation, the orange skill arc, the swing flash, the double
  strike, the gold star, the crit tint and slide, the condition cues,
  the lock layer, the floats and the combat-log readout.
- The guard-beat out-of-sequence bug, named for a developer's card.
- Any game-core or wire change: a chain mark on the snapshot, a chain
  event, a `follows` flag on `ImpactHit`, an unblockable flag, the struck
  hand.
- Paragon and Dervish, the next Steel professions.
- Sound, mechanics and game code.
