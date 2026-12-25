# Steel leaders study: Leadership board F, the signets, the skills, the shouts and Spear Swipe

Study for #5273's Paragon slice, board F (#5922): the thirteen Leadership
skills that are neither a chant nor an echo. It stacks on Paragon C
(`5273-steel-commands-study.md`) for the shouts, on Paragon A
(`5273-steel-spears-study.md`) for the spear, and on Warrior C
(`5273-steel-signets-study.md`) for the leader's own marks. It is a study: a
doc, a board and the script that regenerates both; nothing here is in the
game yet.

- Board: `5273-steel-leadership-study.png` (1076 x 6015, 1945 KB), drawn by
  `scripts/assets/5273-steel-leadership-study.mjs` at 2 px/unit (bodies
  28 px), with close-ups at 2.6x and game-zoom panels at 1 px/unit.
- Kit: `scripts/assets/steel-leadership-vocab.mjs`. The Warrior signets
  vocab now exports `frontOf`, which the temper needs; its art is unchanged.
- Skills: `packages/game-core/src/skills/catalog/paragon.ts`, line numbers
  from `origin/main` `71611fcc4c`, numbers at rank 12.

## Family language

**The one idea: this is the leader who does not shout.** The three shouts
are C's, whole. The other ten are what a leader does without a word: keep
it, ask it, stand guard with it.

1. **The clasp** (a signet's cast): an iron clasp on the spear's shaft, 5 u
   over the hand, with a gold line growing in it, and a steel ring that
   tightens onto it with the cast. The word is held, not spoken, so there is
   no ring on the ground and no bark.
2. **The raised line** (Signet of Return lands): a steel post with a gold
   spine, levered from flat to upright beside the body it raised.
3. **The jaws** (a skill that tests its foe): two steel arcs either side of
   it. The test holds: they shut, gold lit. It fails: they stay open, grey,
   and fade.
4. **The temper** (a fury worn): the Warrior's sliver with a gold spine.
5. **The gathering** (Leader's Comfort): six gold-lined strokes drawn in to
   the leader from all round.
6. **The wings** (the guardian): steel pinions behind the shoulders, gold
   down the leading one. A pair for Angelic Bond, one low wing for Angelic
   Protection.
7. **The hot rim** (Burning Shield): a buckler's edge on the shield side
   with a line of heat along it.

The two elites, Focused Anger and Angelic Bond, carry the family's hairline.
No new hex is mixed. Cost, cast length and amounts size nothing.

## Beside boards

- **Paragon C, the shouts**: the bark, the call, the plate, the move and
  guard shapes, the break and the fade, unchanged. One plate a body.
- **Paragon A, the spears**: the held spear, the bite and the guard spark.
- **Warrior C, the signets**: the sliver, taken whole. Its held signet is
  not: that is a white bead on the blade, worn as long as the status. F's
  clasp lasts one cast. Lion's Comfort's strokes come from the shield side,
  the gathering's from all round.
- **Warrior J, the blocks**: its guard is three marks round the band and
  turns blows for seconds. The hot rim is one arc, spent by one block.
- **Ranger O, the bonds**: a gift with a holder to point at. The wings point
  at nobody; the guard is on the bearer.
- **Arcane's seal**: glass, laid flat and wide. The clasp is iron, on the
  weapon.
- **The Monk's raise and heals**: light from above, with no outline. The
  post is set upright from below and does not glow.

## The thirteen

Rows 1 to 13 of the board, in slice order.

1. **Lead the Way!** (`paragon.lead-the-way`, `:2325`, shout; 5 energy,
   8 s). One ally moves 25% faster, 4 s per ally in earshot, at most 30 s.
   C's call and the move plate, its outer edge lit while the ally walks.
   Said to oneself, the bark keeps the facing.
2. **Make Your Time!** (`paragon.make-your-time`, `:2502`, shout; 10 energy,
   10 s). 2 strikes of adrenaline per other ally in earshot, at most 6.6.
   The ring, the self bark and one chevron on the Paragon. No plate.
3. **They're on Fire!** (`paragon.theyre-on-fire`, `:2531`, shout;
   10 energy, 10 s). Allies in earshot take 29% less damage from Burning
   foes, 10 s. C's order and the guard plate on up to eight.
4. **Spear Swipe** (`paragon.spear-swipe`, `:1811`, attack; 5 energy, 20 s).
   Melee range, +17 damage and Dazed 8.8 s. A's bite without its standing
   spear, and no flight.
5. **Signet of Return** (`paragon.signet-of-return`, `:1271`, signet; 4 s
   cast, 20 s). Raises one dead ally with 13% Health and 3.4% Energy per
   party member in earshot. The clasp, then the raised line.
6. **Glowing Signet** (`paragon.glowing-signet`, `:2144`, signet; 0.25 s
   cast, 15 s). 13 Energy if the foe is Burning. The clasp, the jaws, and
   the Energy glint at the hand.
7. **Awe** (`paragon.awe`, `:2112`, skill; 10 energy, 0.75 s cast, 10 s).
   Dazed 13 s if the foe is knocked down. The jaws, then the renderer's
   daze.
8. **Leader's Comfort** (`paragon.leaders-comfort`, `:1376`, skill;
   5 energy, 2 s cast, 8 s). 66 Health and 18 per ally in earshot, at most 140. The gathering, 300 ms.
9. **Focused Anger** (`paragon.focused-anger`, `:2094`, skill, elite;
   10 energy, 45 s). 120% more adrenaline, 45 s. The temper with the elite
   sliver's teeth and hairline.
10. **Natural Temper** (`paragon.natural-temper`, `:2220`, skill;
    3 adrenaline, no recharge). 33% more adrenaline while not enchanted,
    12.8 s. The plain temper; its gold goes out while the bearer is
    enchanted.
11. **Angelic Bond** (`paragon.angelic-bond`, `:2265`, skill, elite;
    5 energy, 1 s cast, 15 s). For 10 s the next fatal damage to an ally in
    earshot is negated and heals it 164; then it ends on everyone. The pair
    of wings, and the refusal.
12. **Angelic Protection** (`paragon.angelic-protection`, `:2682`, skill;
    5 energy, 30 s). For 10 s, damage over 114 in a second on one other ally
    is healed back. One low wing, which never moves.
13. **Burning Shield** (`paragon.burning-shield`, `:2645`, skill; 5 energy,
    20 s). With a shield held, the next attack skill within 7.8 s is
    blocked, and a melee attacker burns 5 s. The hot rim, its spark and four
    embers.

## Decisions on the open points

1. **The signet: the gold goes to the spear, as a clasp.** C's spine is the
   gold of a word spoken; a signet's word is kept, so the same line sits in
   iron on the weapon. No ring and no bark is how it reads apart from a
   shout. Signet of Return's cast stays on the Paragon, for the client is
   not told which corpse is meant.
2. **The tests: a failed test is drawn.** The jaws come either way, and gold
   is the answer. Nothing at all would look like a lag; a mark with no gold
   teaches the condition. The payoffs stay with the renderer: the Energy
   float and the daze.
3. **The leader's own: the Warrior's shapes with the gold line.** A
   Paragon's fury does what a Warrior's does, so a second shape would say
   one thing twice. The heal differs, because it is the company's. Natural
   Temper does dim: the bearer's statuses are in the snapshot, so this is
   known.
4. **The angelic pair: wings, under the body.** They are steel with edges,
   not a halo, and shared by shape: two for the many, one for the one. The
   refusal is the board's showpiece, 0.6 s: the saved body's wings are
   thrown open in 90 ms with real light, held, then five feathers fall. On
   everyone else they slip off unlit, 300 ms. Falling wings always mean
   somebody was saved.
5. **Burning Shield: a line of heat and seven embers in all**, three on the
   rim and four thrown. No Fire impact; the attacker's flames are the
   renderer's Burning cue. A projectile gets the spark and no embers. No
   shield, no status, nothing drawn.
6. **The three shouts are C's with no Leadership tell.** The status icon
   names the shout.
7. **Spear Swipe is A's bite with `noStand`**, and a projectile art that
   draws nothing and hides the sprite. Nothing new is reserved.
8. **For board E and Motivation**: the clasp is every Paragon signet's
   (Remedy Signet, board I, too), and the jaws are any Paragon test's. The
   wings are the angelic pair's alone.

## Reads apart

Row 15, and the rows named.

- **The board's own at game zoom** (panel 1): the wings, the low wing and
  the hot rim are three outlines. The two tempers differ by the teeth. The
  move and guard plates differ by about two pixels, so there the icon tells.
- **Against Warrior C's signet** (panel 2): a gold line in iron, gone with
  the cast, against a white bead that stays.
- **Against Lion's Comfort** (panel 3): six strokes from all round against
  three from one side. Against a Monk's heal: neither has light.
- **Against Warrior J and D's refrain** (panel 4): one hot arc abeam,
  against three marks round the band, and one small blade astern.
- **Against Rage of the Ntouka** (row 9, panel 2): the gold line. It is thin
  at game zoom, and the icon backs it.
- **Against C and Warrior L's plates**: C's shouts and F's look alike on
  purpose; L's has no gold.

## The stack

- **Six marks on one body** (row 16, panel 1): both wings, the hot rim,
  Focused Anger, D's refrain and one plate. The plate is Lead the Way!'s
  over Never Surrender! and They're on Fire!, the first worn id.
- **Two tempers**: one sliver a body, the first id, over F's two and the
  Warrior's two. Focused Anger covers Natural Temper.
- **Eight facings** (row 16, panel 3): the wings are the screen's and never
  turn. The temper, the plate and the hot rim turn with the body, and slide
  off the top to clear the health bar.

## Floors

Row 14 puts the kit on four shipped floors.

- **Heavenly ground** (`#e8dfc8`): the refusal's light is lost on cream; the
  opened wings' iron outline carries the beat. The open jaws are the
  faintest mark.
- **Wet sand** (`#878472`): the open jaws are near the floor's grey. They
  may not go under 0.5 before they fade.
- **Training Ground grass** (`#353926`): all of it reads.
- **The hall** (`#3a3834`): the steel is brightest, the iron does least.

**Load**: They're on Fire! over a team of eight under Angelic Bond (row 16,
panel 2) is one ring, one bark, eight chevrons, eight plates and eight pairs
of wings. A spent Bond is one refusal and at most seven quiet falls. The
light is one per refusal. `MAX_SHOUT_MARKS` (64) caps the chevrons.

## Reduced motion

As A and C (row 16, panel 4). The clasp stands closed through the cast. The
raised line stands upright, 0.6 s. The jaws are drawn shut or open, 0.5 s:
over the bodies for the still flash (0.15 s), then on the ground, where a
foe lying down may hide part of one.
The gathering is its first frame, 300 ms. The refusal is the opened wings
and their light, still, 0.6 s, then a fade with no feathers; the other wings
fade in place. The hot rim's block is the spark on the cold rim, and no
ember flies.

## For the renderer

Checked against `origin/main` `71611fcc4c` on 2026-12-24.

- **The shouts** are C's helpers. `RALLY` (`steel-shouts.ts`) gains
  `lead-the-way` (move) and `theyre-on-fire` (guard) in sorted place.
  `shoutMarksFor` already gives the ring and the chevrons, Make Your Time!'s
  one chevron included.
- **Spear Swipe** does spawn a real, very short projectile, with
  `attackSkillId` set. The scene keeps an attack skill's sprite whatever its
  projectile art paints, so the art paints nothing and sets `noSprite`, or
  the default javelin shows. The bite is the impact on the hit, as A's; the
  daze is the renderer's.
- **The clasp** is `SkillSignature.cast`, in place of the generic hand glow,
  from `beat.progress` while casting; lit on `released`, nothing on
  `stopped`. `CastFrame` carries no target. Its `hand` is the spear's tip,
  not the grip, so the clasp sits 7 u down the shaft from there (#5933).
- **The raised line** is an impact on `hit.raised`.
- **The jaws** are an impact with `emptyTarget: true`: a failed test still
  sends `skill-used` with its target and no other event. Shut when
  `frame.energy` is set (Glowing Signet) or the hit's `applied` holds
  `dazed` (Awe). `hit.knocked` is no test for Awe: it is set by a knock-down
  in that message, not by one already there. They are drawn over the
  bodies: a foe lying down would hide one of them (#5933).
- **The gathering** is an impact on the caster's `hit.healed`.
- **The tempers** are `onBody` on the first worn id of the four slivers.
  Natural Temper is out while any id in `OnBodyFrame.worn` has
  `findStatusDefinition(id)?.category === "enchantment"`.
- **The wings and the low wing** are `onBody`, painted under the body in
  screen space. `hitBounds` must hold the refusal's reach, r+25.
- **Gap 1, Angelic Bond: the save has its own message.** The blow's message
  carries a `status-expired` for `angelic-bond` on the bearer, and no damage
  or death for the packet. A second message follows, `cause: "skill"`,
  `skillId` `paragon.angelic-bond`, the casting Paragon as its source, with
  the `heal` on the saved bearer. So the refusal is the impact on a
  `hit.healed` with no `applied`; the cast is the one with `applied`.
  - The other copies end with no event. Each leaves the snapshot early, and
    `endsAt - clock > ENDED_EARLY` in the bearer's `OnBodyEnd` tells that
    from a run-out (`arcane-misstep.ts` is the precedent). The saved body
    ends early too and must skip its own fall when the refusal plays.
- **Gap 2, Angelic Protection: none, left to the existing looks.** The heal
  sits in the attacker's message under the attacker's skill, and nothing
  names Protection. The green float is the read.
- **Gap 3, Burning Shield: there is an event.** `attack-blocked` is in the
  attacker's message. A second message, under `paragon.burning-shield` with
  the bearer as its source, carries the `status-expired` and, for a melee
  attacker, `status-applied` `burning` on it. So the spark is the bearer's
  `OnBodyEnd` with `spentBy` `paragon.burning-shield`, and the embers are
  the impact on the hit that began to burn.
- **Gap 4, Make Your Time!: none, left to the existing looks.**
  `adrenaline-gained` is dropped on the wire (`wire.ts`), so an online
  client sees `skill-used` alone. The signature must not use the event
  offline either, or the two would differ.

No wire, game-core or frame field is added.

### Gaps, named

None is filled here.

- **Glowing Signet at full Energy** sends no Energy event, so a test that
  held is drawn as one that failed.
- **A Paragon who left the match** before the Bond was spent: no heal
  message, so no refusal. The bearer's wings fall like the others'.
- **Any block spends Burning Shield**, another status's too, as the rules
  have it. The spark is right in both cases.
- **The party members counted** by Signet of Return, Leader's Comfort, Lead
  the Way! and Make Your Time! are inside the amounts. Nothing counts them.
- **They're on Fire!'s reduction** is inside the damage number.

### Slice cut

Three slices, lane `area:render-5`, after D's slices, one after the other:

- **1F1, the shouts and Spear Swipe (4)**, rows 1 to 4: the two ids in
  `RALLY`, the self bark, the bite without a flight.
- **1F2, the signets, the tests and the leader's own (6)**, rows 5 to 10:
  the clasp, the raised line, the jaws, the gathering, the temper.
- **1F3, the angelic pair and Burning Shield (3)**, rows 11 to 13: the
  wings, the refusal and its light, the hot rim and its answer.

## Open points

1. **The hot rim over the wings** (row 16, panel 1) hides most of one folded
   wing on the shield side. The other still shows. If the pair is lost in
   play, raise the folded reach from r+8.5 to r+11.
2. **A Bond spent out of sight**: seven bodies drop their wings and the one
   saved may be off screen. That is true and may puzzle; no arrow is added.
3. **The failed jaws** may be noise for a Paragon who presses Glowing Signet
   on recharge. If so, shorten them to 200 ms; do not drop them.

## Out of scope

- Any `.ts` under `apps/web/src/render`; the slices build it.
- Boards D and E (chants and echoes), Motivation (G, H), board I (Remedy
  Signet).
- The renderer's own ring, chevrons, cast bar, floats, Dazed and Burning
  cues, knock-down pose and status icons.
- Any game-core, catalog, status or wire change.
