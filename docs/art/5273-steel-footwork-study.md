# Expertise, the stances: signature study (Ranger slice, board F)

Part of #5273. Board F of the Ranger's line: the eight Expertise
stances, Lightning Reflexes, Escape, Whirling Defense, Dodge, Zojun's
Haste, Practiced Stance, Expert's Dexterity and Trapper's Speed, and
Throw Dirt as the ninth, the Expertise touch defence that keeps them
company. The board is
[`5273-steel-footwork-study.png`](5273-steel-footwork-study.png), drawn
by `scripts/assets/5273-steel-footwork-study.mjs` from
`scripts/assets/steel-footwork-vocab.mjs`. That vocabulary stacks on
board E's `steel-preparation-vocab.mjs` (and through it on boards A to
D and the Warrior's `steel-study-vocab.mjs`), and borrows the band, the
streaks, the stride and the teeth from the Warrior's stance kit,
`steel-stance-vocab.mjs`. The doc is the reasoning and the renderer
notes.

The board takes boards A to E whole: the point on the draw, the smear
in flight, the strike and the standing shaft on the land, the push
([`5273-steel-arrows-study.md`](5273-steel-arrows-study.md)), the pin
([`5273-steel-interrupts-study.md`](5273-steel-interrupts-study.md)),
the arrow that changes
([`5273-steel-volleys-study.md`](5273-steel-volleys-study.md)), the
plain arrow that pays
([`5273-steel-payoffs-study.md`](5273-steel-payoffs-study.md)) and the
fletch the prepared Ranger wears at the quiver slot
([`5273-steel-preparations-study.md`](5273-steel-preparations-study.md)).
From the Warrior it takes the stance band and the stride's grammar
([`5273-steel-stances-study.md`](5273-steel-stances-study.md)). It adds
**one idea across all nine: the Ranger is light on its feet.** A stance
is a 0 s self cast that puts one `stance` status on the Ranger whose id
is the skill's, and nothing else: no cast bar, no arrow, no land of its
own. So the look lives on the Ranger while the status is worn, in the
renderer's stance band, and in the status's `end` beat. Only two of the
nine ever touch a foe, and both do it through a message of their own:
Whirling Defense's splash and Throw Dirt's blind. What separates the
nine is the mark on the band and what the frame really carries:
`moving`, `facing`, `startedAt`, `endedBySwing`, `spentBy`, a `damage`
or an `applied`. Speed, block chance, swing time, attribute and
duration are amounts and are never read.

## Family language

**A vane on the band.** The renderer draws every stance the same way:
a flat pale steel band at r+1.25 (`body-rings.ts`,
`STANCE_BAND_OFFSET`), one band however many stance-category statuses
are worn, and three pale streaks behind the body while it moves
(`stanceStreak`). The Warrior's board B put steel plates on that band:
the stride's spurs behind, the teeth in front, the plates all round.
The Ranger's board puts **vanes** there: a feather of fletch green
(`#8fd36b`, board A's vane colour), edged fletch-dark (`#4f8a3a`) so it
holds on grass, with a steel quill (`#c4ccd6`) from the base to 0.8 of
its length. A vane is 5 u long and 1.8 u across its belly, and stands
off the band's outer edge (r+2). Elites carry gold (`#d4a72c`), board
A's elite rim moved onto the mark, as board E moved it to the token's
band: every quill of Escape's fan and the lead vane of its wake, both
quills and the point of Expert's nock, and the tie of Practiced
Stance's bundle. The bundle's own quills stay steel, so three spare
arrows in a tie never read as a second gold fan. The green is the family's: the Ranger's fletching, the
Ranger's leaves, the Ranger's vanes.

**Where the vane stands says what the stance does.** The Warrior's
grammar holds, with the Ranger's shapes in it:

- **The fan, at the front.** Vanes spread across the band toward
  `facing`, the arrows turned: a block. Five vanes over 2.4 rad is the
  all-block fan (Lightning Reflexes, Escape). Three over 1.1 rad is the
  **half fan**, the projectile-only block (Dodge, Zojun's Haste). The
  outer vanes are a little shorter, so the fan reads as a fan and not
  as a crown.
- **The wake, at the back.** The speed mark. While `moving` is set, two
  or three thin 6 u vanes stream off the band's back along it. While
  the body stands, one short vane folds flat behind `facing`. The wake
  is set off the centre line, 2.6 u either side for two vanes, 0 and
  3.6 u for three, and the reason is the stack (below). Dodge's wake is
  the **sidestep**, the two vanes turned 0.55 rad aside; Zojun's
  Haste's is the **run**, three straight.
- **The whirl, all round.** Eight vanes at every 45°, each canted
  0.7 rad off the radial so the ring reads as turning. Whirling Defense
  alone, the one stance whose block pays in a message of its own.
- **The nock, tight at the front.** Two 4 u vanes 0.3 rad either side
  of `facing`, and a 3 u steel point out between them: the arrow
  nocked and ready. Expert's Dexterity. Tight where the fan is wide, so
  the two attack-speed stances read apart by spread.
- **The bundle, at the bow-hand flank.** Three spare vanes bound with a
  tie, 1.05 rad off `facing` on the bow-hand side: the Ranger carries
  more. Practiced Stance; the tie is gold.
- **The lashing, at the back.** Two vanes crossed under an iron knot
  with a steel pin, lying along the band rather than standing off it: a
  trapper's knot, quick hands. Trapper's Speed.

**The top of the band is not kept free.** The Warrior's plates could
leave it to Arcane (the Mesmer charms at the hoop's top, `hoopTopOf`,
`arcane-interrupts.ts:316`); the Ranger's marks key on facing, the fan,
the half fan and the nock at the front, the wake and the lashing at the
back, so a Ranger facing up-screen puts its fan there and one running
down-screen its wake, and the whirl is a ring and is there always. What
keeps the charm row readable is contrast, not a reserved sector: the
charms are Arcane's own colour and glyph-sized, the vanes thin green
slivers standing off the band, and the overlap holds only while the
facing is straight up or down.

**The take is the Warrior's.** A stance has no cast and no cast bar, so
the band and the mark appear at once, with one pale ring leaving the
band over 150 ms from `startedAt` (`taken`), as board B draws it and as
`steel-stances.ts` paints it. The family shares the ring; the mark is
what says which family. Throw Dirt is the exception, a 1 s cast with
the renderer's cast bar and glow and a `cast` hook of its own.

**The ends.** Four of the eight end on something the Ranger does, and
each of those ends arrives in the attack's own message as a
`status-expired`. The board draws that as the **shed**: the whole mark
slides off the band along the attack, 2 to 9 u, fading, and two loose
vanes tumble behind it, 250 ms. It plays when the end beat's frame has
`endedBySwing` (a plain swing or shot) or `spentBy` (an attack skill).
Every other end, the run-out, a new stance replacing the old, a strip,
is the plain 300 ms fade of the mark with the band, and the board does
not tell those three apart because the frame cannot.

**Nothing of ours loops, and nothing keys on an amount.** No vane
flutters, no fan breathes, no wake streams while the body stands. The
wake's two states key on `moving`, which is a frame field, not on time.
The 33%, the 75%, the 65%, the 0.67, the 0.85, the +1, the 3.46, the
0.75 and the 12.6 s are the catalog's and stay there.

### Beside boards A to E and the Warrior's board B

Board A's point rides the nocked arrow; board B's spark sits at the bow
hand; board C's tells ride the arrow; board D's return comes back to
the grip; board E's fletch stands at the quiver slot, the back shoulder,
raised 6 u. Board F's vanes stand on the band, outside the body, at
r+2 and beyond. None of the six places is another's, and the only two
that come near, the quiver slot and the band's back, are kept apart by
the wake's offsets (§ The stack). Against the Warrior's board B, the
band, the streaks and the ring are shared because they are the
renderer's; the marks differ in material, steel plates against green
vanes, before they differ in shape. A Ranger and a Warrior running side
by side in a stance read apart at 1 px/u by colour alone.

## The nine

Numbers from `catalog/ranger.ts` and `statuses/ranger.ts` at rank 12.
All nine cost Energy; the eight stances cast in 0 s on the caster and
put a `stance` status whose id is the skill's bare slug.

### Lightning Reflexes

10 Energy, 45 s recharge, 9.8 s. Block 75% of everything; the bow takes
0.67 as long (`statuses/ranger.ts:122`). **The fan**, five vanes toward
`facing`, the widest fan on the board and the only mark it wears. The
quicker bow is the renderer's pose (`attackDurationMultiplier` feeds
the swing's length, which no status look reads), and the fan does not
claim it. Moving, the renderer's streaks draw behind it as behind every
stance, and no wake: Lightning Reflexes is not a speed stance, and the
streaks are the renderer's cue, not ours. A block is the renderer's
guard beat on the Ranger (`attack-blocked`, the pale flare and the
float); the fan does not react, because `attack-blocked` carries only
`targetId` (`effects.ts:286`) and the block could be Aegis's or
Guardian's. The stance block tell is cut (§ For the renderer).

### Escape

Elite. 5 Energy, 12 s recharge, 6.6 s. 33% faster, block 75% of
everything, ends when the bearer attacks in melee (`:129`). **The gold
fan and the wake.** Standing, the fan and one short vane folded behind
`facing`; moving, the wake's two vanes stream off the back along
`moving`, over the renderer's streaks. A bow shot under Escape ends
nothing: `endsWhenBearerAttacksInMelee` is melee only, so the Ranger
shoots on with the mark worn, board A's draw and board E's fletch above
it. A melee swing ends it at release (`bearerAttacked`,
`weapon-attack.ts:1185`, called at the swing's release), the
`status-expired` in the swing's own message: the **shed**, the fan and
the wake sliding off along the swing. `endedBySwing` for a plain swing,
`spentBy` for a melee attack skill.

### Whirling Defense

10 Energy, 60 s recharge, 17.6 s. Block 75% of everything, and a
blocked projectile deals 10 typeless damage to every foe adjacent to
the Ranger (`:139`, the `bearer-blocks-projectile` trigger, `skillId:
ranger.whirling-defense`). **The whirl**, eight canted vanes all round,
standing or moving the same. It is the only all-round mark on the board
and never reads as board E's fletch or the Warrior's plates. The splash
is the one stance payoff on the board, and it is the server's word: the
trigger fires only when this status made the block (`recordBlock`,
`status.ts:3472`, for the status whose roll share blocked), and the
splash arrives as its own `cause: "skill"` message under
`ranger.whirling-defense` with one `damage` per adjacent foe
(`#logFired`, `simulation.ts:7182`). Ours, from that message: the
vanes **flung** off the band at the Ranger, 2 to 9 u out and turned a
quarter, fading (drawn at the body, `casterFeet`, with `casterBounds`
reaching the band from the hand), and a **cut**
at every foe with a `damage`: two short edge-white strokes crossing at
the body's edge toward the Ranger, over a small fletch-green star. The
float is the renderer's and the 10 is never read. A blocked sword: the
guard beat alone, no message, nothing of ours. A blocked arrow with no
foe adjacent: no `damage`, no message, the whirl holds still.

### Dodge

5 Energy, 30 s recharge, 9.8 s. 33% faster, block 65% of projectiles,
ends when the bearer attacks (`:187`). **The half fan and the
sidestep.** Standing, three tight vanes at the front and one short
vane folded behind; moving, the sidestep, two vanes off the back turned
0.55 rad aside, stepping out of the line. The end fires at release
(`bearerAttacked` on the projectile's firing, `simulation.ts:9969`),
before the arrow lands, so the shed goes with the release and not the
landing: the arrow is still leaving the bow while the half fan and the
sidestep slide off. A plain shot is `endedBySwing`; Savage Shot is
`spentBy`.

### Zojun's Haste

5 Energy, 30 s recharge, 9.8 s. The same status shape as Dodge (`:196`):
33% faster, 65% of projectiles, ends on any attack at release. **The
half fan and the run**, three straight vanes, the middle on the centre
line, 6.5 u. Standing, the twins are near kin and that is honest.
Moving, the splay against the straight run is the whole difference, and
it is enough at 1 px/u (§ Reads apart). Nothing else may tell them
apart: the same shed on the same release, the same fade.

### Practiced Stance

Elite. 5 Energy, 15 s recharge, 32 s. Preparations recharge 50% faster
and last 3.46 as long (`ownSkillModifiers`, `:537`). **The bundle**,
three spare vanes bound with a gold tie at the bow-hand flank. It says
"preparations" and nothing about how long. Worn with a preparation, the
fletch stands at the quiver slot exactly as board E draws it, not
lengthened, brightened or retimed: a preparation's longer `endsAt`
under Practiced Stance is not a field, and comparing durations would
be a client heuristic. The bundle sits at the front flank, the slot at
the back shoulder; they never meet. The run-out is the plain fade.

### Expert's Dexterity

Elite. 5 Energy, 20 s recharge, 16.2 s. The bow takes 0.85 as long and
Marksmanship is +1 (`:609`). **The nock**, two tight gold-quilled vanes
and the steel point between them. The full draw passes over it: board
A's bow and point ride above the band, the nock sits under the bow
hand. Nothing of ours quickens, and the attribute delta has no event.
The run-out is the plain fade; nothing ends it early.

### Trapper's Speed

5 Energy, 20 s recharge, 25 s. Traps set in 0.75 of the time and
recharge 25% faster; ends when the bearer hits (`:653`). **The
lashing**, two vanes crossed under an iron knot at the band's back,
lying flat. It says "the trapper's tools" and nothing about a trap:
traps are board I, and a trap set under it is not drawn faster. Moving,
the renderer's streaks and the lashing unchanged, no wake: it is not a
speed stance for the feet and must not read as one beside Escape's or
Zojun's. The end fires on the landing (`bearerHit` and
`endOnBearerHit`, `weapon-attack.ts:1244` and `:1256`), in the hit's
own message, so the shed goes with board A's strike and the renderer's
gold star, not with the release. `endedBySwing` for a plain arrow,
`spentBy` for an attack skill; a miss ends nothing.

### Throw Dirt

5 Energy, 1 s cast, 30 s recharge, touch range (`catalog/ranger.ts:515`).
Blind for 12.6 s on the target and every foe adjacent to it, through
the shared `blind` condition (`statuses/common.ts:22`). Not a stance:
a `cast` hook and an `impact`. **The cast:** the renderer's cast bar
and glow, and at the cast hook's `hand` a fist of iron-dark grit held
low (`#262a31`), three lit dust motes (`#c9b48a`) lifting with
`progress`. Nothing at the feet, nothing at the foe before the message.
**The land:** the cast's message under `ranger.throw-dirt` with a
`status-applied` blind per foe it reached. Ours, per `applied`: the
**puff**, a burst of grit at face height, iron grains with lit dust,
5 to 8 u wide, falling 300 ms. A foe already blind gets the event too:
`landStatus` (`effects.ts:1652`) reports `status-applied` whatever
`applyStatus` returns, and there is no resist path. Only an immune foe
sends nothing (`:1629`), and an invulnerable one sends `invulnerable`,
no puff. The art never counts bodies or measures the adjacency itself. The blind cue, four smoke blobs circling the head
(`body-conditions.ts:444`), and the float are the renderer's.

## Reads apart

- **The nine from each other.** At 1 px/u, eight Rangers in eight
  stances beside a bare one: a wide fan, a gold fan with a wake, a
  whirl, a half fan with a splay, a half fan with a run, a bundle, a
  tight nock, a cross. Each is a silhouette, not a detail: count and
  spread at the front, presence and shape at the back, a ring or not.
- **Dodge from Zojun's Haste.** Standing, kin by design. Running, the
  sidestep's two vanes turned out against the run's three in a line.
  The board shows both states side by side at game zoom; the splay is
  readable at 1 px/u because the two vanes diverge by 5 u at their
  tips while the run's stay parallel.
- **From boards A to E.** Nothing of board F rides an arrow or stands at
  the quiver slot. A Ranger in a stance with a preparation worn shows
  the fletch above the back shoulder and the vanes outside the band:
  same green, two places.
- **From the Warrior's stances.** Same band, same streaks, same ring;
  green vanes against steel plates. Even the shapes that rhyme, the
  wake with the stride, the nock with the teeth, differ in material and
  in silhouette: a feather against a spur, two vanes with a point against
  a row of teeth.
- **From the band and the streaks.** The band is a pale circle, the
  streaks pale lines behind: both the renderer's, both steel-pale. Every
  vane is green and sits across the band's edge, so a mark is never
  mistaken for a thicker band or a fourth streak.
- **From blind's cue.** Throw Dirt's puff is a burst of grit that falls;
  the cue is smoke that circles. The puff is over in 300 ms, the cue
  lasts the condition.

## The stack

Stances replace each other (`stance` is in `EXCLUSIVE_CATEGORIES`,
`status.ts:97`), so there is never more than one mark on the band, and
the renderer draws one band however many statuses in the category
(`body-rings.ts`). The stack that matters is a stance plus a
preparation plus an enchantment: the band at r+1.25, the brass ring at
r+3.25 (`ENCHANT_RING_OFFSET`), the fletch at the quiver slot (0.55 r
back of centre, raised 6 u) and the vanes from r+2 out.

The one facing where the slot and the band's back come close is the
Ranger running straight down the screen: the slot then sits over the
band's back, the fletch's head reaching to about r+4 above the body.
That is why the wake is set off the centre line: Escape's two vanes
at 2.6 u either side pass the fletch's 3 u head with a hair to spare,
and the run's outer vanes at 3.6 u pass it clean. The run's middle
vane, at 0 u, is the one mark that crosses the fletch's tail, same
green on same green, at a facing a running Ranger holds for a moment;
the vocab header, the row 11 caption and this line say the same. The lashing lies flat
along the band and reaches 3 u either side, below the slot's reach. The
bundle sits at the front flank and the nock at the front; neither comes
near the slot at any facing. The board's stack panel shows Zojun's
Haste running down with Trapper's Focus worn and an enchantment, and
Trapper's Speed facing right with Rapid Fire: three greens, two rings,
no smear.

## Floors

- **Heavenly ground `#e8dfc8`**, the risk: the pale band nearly matches
  the stone, and the renderer's streaks with it. The vanes hold on their
  green and their dark edge; the steel quill is lost here and is not
  needed. The grit puff is the darkest thing on the floor and reads
  first.
- **Wet sand `#878472`**: the band is a shade lighter than the sand and
  holds; the green sits well off the grey; the quills read. The puff's
  lit dust is close to the sand and holds on its iron grains.
- **Training Ground grass `#353926`**, the risk for the vanes: green on
  green. They hold on their fletch-dark edge and the steel quill, as
  board A's vanes and board E's leaves do, and the pale band under them
  frames every vane. The puff reads by its lit motes.
- **The hall `#3a3834`**, the family's best: the band glows, the vanes
  sit green on pale steel, the gold quills show as gold. The puff's
  grains vanish into the floor and it reads by its dust alone, which is
  enough at touch range.

## Reduced motion

The take ring is cut, as the Warrior's is. The shed is one frame held
300 ms, the mark a third of the way off and the loose vanes apart. The
flung whirl stands at half reach. The puff hangs mid-fall; the grit
stands at its lifted height. The wake keeps its two states, because
they key on `moving`, not on time. The renderer draws no streaks under
reduced motion already. Nothing shakes.

## For the renderer

Checked against `origin/main` 68156d0fc6 on 2026-12-20:
`packages/game-core/src/skills/status.ts`, `statuses/ranger.ts`,
`catalog/ranger.ts`, `effects.ts`, `weapon-attack.ts`,
`match/simulation.ts`, and `apps/web/src/render/combat-feedback.ts`,
`cast-beats.ts`, `skill-signatures.ts`, `guard-beats.ts`,
`body-rings.ts`, `body-conditions.ts`, `status-icons.ts`,
`steel-stances.ts`.

- **Every stance is `onBody` for its own status.** Each of the eight is
  one `apply-status` on the caster whose status id is the skill's slug,
  so `onBodyOf` (`skill-signatures.ts:827`, through `ownStatusesOf`,
  `:781`) maps each status to its skill with no new plumbing. The marks
  are `paintOver`, on the band, over the body and under its bars;
  `paintUnder` is empty. The band and the streaks stay the renderer's
  (`bodyRings`, `stanceStreak`, `body-rings.ts:121` and `:232`); the
  marks start at r+2, the band's outer edge, as `steel-stances.ts`
  places its marks at `OUT` (`:55`).
- **The wake keys on `moving`** (`OnBodyFrame.moving`, `:514`): two or
  three vanes along it while set, one folded vane behind `facing`
  (`:519`) while `undefined`. The fan, the half fan, the nock, the
  bundle and the lashing key on `facing`. The whirl keys on nothing.
  The take ring keys on `startedAt` (`:523`), 150 ms, and is the same
  ring `steel-stances.ts` paints (`paintTaken`, `:417`); share it. No
  amount drives a look.
- **The ends are the `end` beat** (`OnBodyEnd`, `:623`). With `spentBy`
  (`:572`) or `endedBySwing` (`:578`) set, the shed, 250 ms. Otherwise
  the 300 ms fade. The field that is set says what ended it:
  - Escape, on a melee attack: `bearerAttacked` (`weapon-attack.ts:1185`)
    at the swing's release (`:1537`) or the attack skill's (`:1639`);
  - Dodge and Zojun's Haste, on any attack: the same, and for a bow shot
    at the projectile's firing (`simulation.ts:9969`), so before the
    landing. The end beat plays at the release, and the arrow's own
    land, board A's, comes after it;
  - Trapper's Speed, on a hit: `bearerHit` and `endOnBearerHit`
    (`weapon-attack.ts:1244`, `:1256`) on the landing
    (`simulation.ts:10305` for arrows), in the hit's message.
  - `SpentEnds` (`guard-beats.ts:149`) takes `cause: "skill"` and
    `cause: "weapon"` messages (`:163`), holds them 0.5 s (`:139`) and
    hands `spentBy` (`:180`) and `endedBySwing` (`:185`) to the frame.
    A `status-expired` for a run-out carries no message; a replacement
    has no event of its own; a strip is `status-removed`
    (`effects.ts:183`). None of the three sets either field, so all
    three are the fade.
- **The stance block tell is cut.** `attack-blocked` carries only
  `targetId` (`effects.ts:286`), and no event says which status
  blocked. A Ranger under Lightning Reflexes, Escape, Dodge or Zojun's
  Haste may also be under Aegis, Guardian or Whirling Defense, so a
  fan that lit on a block would lie one time in several. The guard beat
  (`GuardBeats.add`, `guard-beats.ts:37`, `frame.guardBeat`, `:530`)
  stays the renderer's, and the fan holds still. A server-derived
  `blockedBy` on `attack-blocked` would be a new wire field and is not
  on this card; recommend cut, and the board is drawn as if cut.
- **Whirling Defense's splash is an `impact` under
  `ranger.whirling-defense`.** The trigger message (`#logFired`,
  `simulation.ts:7182`) has `cause: "skill"`, `skillId:
ranger.whirling-defense`, `sourceId` the Ranger, and one `damage` per
  adjacent foe. The cut draws at each hit with a `damage`; the flung
  vanes draw at `frame.casterFeet` (`:368`), the body, not
  `frame.caster`, which is the hand, and need `casterBounds` (`:438`,
  #5403) sized from the hand so it covers the band's radius. The
  message exists only when the block was this status's (`recordBlock`,
  `status.ts:3472`) and a foe was adjacent, so a blocked melee swing
  and a lonely block draw nothing of ours. Never the 10.
- **Throw Dirt is `cast` plus `impact`.** The cast hook draws the grit
  at `CastFrame.hand` (`:117`) with `beat.progress` for `casting`,
  nothing for `stopped`, the 0.15 s `released` fade. The impact draws
  the puff per hit with `applied` blind, from the message under
  `ranger.throw-dirt`. The blind cue (`body-conditions.ts:444`) is the
  renderer's and is not repainted.
- **Practiced Stance and Expert's Dexterity have no beat but the take,
  the worn and the fade.** `ownSkillModifiers` and `attributeDeltas` log
  nothing; a preparation's longer `endsAt` under Practiced Stance is
  visible only as `endsAt` and is not compared to anything.
- **Cut, with the reason:** the 33% (the stride is `moving`, the number
  is the catalog's); Lightning Reflexes' and Expert's Dexterity's
  attack speed (the renderer's `swingTotal`, which no status look
  reads); the +1 Marksmanship (no event); Trapper's Speed's faster set
  (traps are board I, and the set time is not on the frame); any trap
  or interrupt claim; the stance block tell (above).
- **Nothing in the bar changes.** The stance icon is the pentagon plate
  (`status-icons.ts:8`); the mark is on the body only.
- Reduced motion: the take ring is cut, the shed and the flung whirl
  are one frame held 300 ms, the puff hangs, the wake's two states
  stay.

## Out of scope

Boards A to E and their slices (issues 5464, 5472, 5474, 5488, 5491,
5499, 5500, 5506, 5508, 5516 and 5517). The Wilderness Survival
stances, Natural Stride, Serpent's Quickness, Storm Chaser, Melandru's
Resilience, Dryder's Defenses and Storm's Embrace (board G); traps
(board I); Infuriating Heat and the rituals (board J); the Beast
Mastery stances (board O); Archer's Signet (open point below); the
Warrior's stances; the renderer's stance band, speed streaks, bow
pose, cast glow, guard beats, blind cue and floats; sound; mechanics;
game code.

## Open points for the architect

- **The stance block tell:** cut, as drawn, or a server-derived
  `blockedBy` on `attack-blocked` on a card of its own. The board
  recommends cut: four stances would gain a flare the guard beat
  already gives, at the price of a wire field.
- **The ninth:** Throw Dirt is drawn. Archer's Signet (Expertise elite
  signet, a worn `skill-effect` with no event) would be a token only,
  with no beat of its own; it fits board G's worn row or a later Ranger
  card better than this one.
