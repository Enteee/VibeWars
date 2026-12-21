# Spawning Power, the gifts: signature study (Ritualist slice, board I)

The ninth Ritualist slice of the signature visuals epic (#5273), board I
of the ten the Ritualist plan cuts, and the first of two in Spawning
Power: the ten self-enchantments (Boon of Creation, Explosive Growth,
Spirit's Gift; Wielder's Zeal, Wielder's Remedy, Spirit's Strength,
Renewing Memories; Spirit Channeling, Sight Beyond Sight, Ghostly
Haste), the one weapon spell (Weapon of Renewal) and the one binding
ritual (Empowerment). Boards F to H threw Channeling's shard at foes.
Board I is mostly **the Ritualist working on herself**: three
enchantments pay when she makes a creature, four ride her weapon spells,
three just sit on her.

The whole board is one idea: **nothing new is invented: board I is board
B's shell worn ten ways, and it pays only in the message its trigger
sends.** The ten enchantments are board B's shell on the shoulders, in
three family shapes. Weapon of Renewal is board C's one-link guard cuff
with a tag of its own, and Empowerment is board A's bind and aura stance
with a mark of its own. Every payoff is an earlier board's shape: board
F's `gather` on `energy`, board C's `mend` climb on a `healed` hit,
board C's cleanse on `removed`, board F's shard on a `damage` hit. What a
spirit, a new creature, a weapon spell or a held item adds shows only as
the event it put in the message, never as a spirit standing near or a
cast being guessed at, as on boards E, G and H.

Board I on one sheet: `scripts/assets/5273-spirit-gift-study.mjs` draws
`5273-spirit-gift-study.png` (1076 by 6678, 2.63 MiB) with the kit in
`scripts/assets/spirit-gift-vocab.mjs`. That kit imports board H's
`spirit-rest-vocab.mjs`, and through it boards G, F, E, D, C, B and A,
as each board imports the last. It adds on top: `GIFT_FAMILIES`,
`GIFTS`, `RENEWAL_TAG`, `EMPOWER_MARK`, `SHELL_SEATS`, `SPLIT_GAP`,
`HALF_SPAN`, `BEAD_ANGLES`, `ARMED_LEN`, `SHELL_CAP`, `TAG_CAP`,
`TAG_ROW_Y`, `TAG_K`, `arcPts`, `shellC`, `seatR`, `bandW`,
`weaponSide`, `giftTag`, `giftShell`, `tagRow`, `wornShells`,
`shellForm`, `shellSettle`, `shellShed`, `cleanseOf`, `renewalCuff`,
`wornRenewal`, `settleRenewal`, `shedRenewal`, `empMark`, `empSpirit`,
`empArrive`, `empDepart`, `growthShard` and `unfeelingTag`. To read apart
from, it adds `monkEnchant`. **No earlier kit is touched**: board B's
`shell`, `cuff` and `tag`, board C's `guardBand`, `mend` and the rest
are called as they are, and nothing recolours a board A to H look. Board
C's `GUARDS` and board A's `KINDS` are typed to their own sets, so
Renewal's tag and Empowerment's mark live in the new kit.

The sheet's rows:

- row 0, the family;
- rows 1 to 11, the twelve skills at 1.4 px per unit, four beats each
  (the cast; the land; the work or the payoff; the end, or not). Sight
  Beyond Sight and Ghostly Haste, which have no payoff at all, share
  row 9;
- row 12, the floors;
- rows 13 and 14, reads apart at 1 px per unit;
- row 15, the stack, at 1.2 px per unit;
- row 16, the reduced-motion stills.

Numbers are the catalog's at rank 12
(`packages/game-core/src/skills/catalog/ritualist.ts`,
`statuses/ritualist.ts`), checked on `origin/main`.

![Spirit gift study](5273-spirit-gift-study.png)

## Family language

Everything is boards A to H's: the grey-green ash, the iron, the core
tone spent only on the beat the payoff happened, nothing over r+8.
Board I adds three shell shapes, one stack rule, eleven tags, one mark
and one state.

**The shell sits on the shoulders.** Board B set the Spirit enchantment:
Armor of Unfeeling is ash settled over the caster's own shoulders, an
arc of ash-dark under ash with the pale rim at r+3, no chain (there is
no one to lay it to). It reads apart from a Monk enchantment (the ring
and light from above) by sitting on the body, and apart from a weapon
spell by its seat. Board I keeps the seat, the band and the rim, and
breaks the band three ways, one per family:

- **The split shell (the creation three: Boon of Creation, Explosive
  Growth, Spirit's Gift):** the arc broken at the crown by a 44° gap,
  two shoulder caps. Something comes out of it.
- **The half shell (the four weapon-spell riders: Wielder's Zeal,
  Wielder's Remedy, Spirit's Strength, Renewing Memories):** the arc on
  the weapon side only, 90° from the crown down to the shoulder, ending
  in one iron link, board B's weapon-spell link. It leans to the hand.
- **The beaded shell (the plain three: Spirit Channeling, Sight Beyond
  Sight, Ghostly Haste):** the arc as four separate beads of ash.

Board B's own arc is unbroken. Each shape is told from it and from the
other two by where the band breaks, never by a hue. **Within a family
the skills share the shell**: the tag names the skill (a close read) and
the payoff carries it at game zoom.

**The tags.** Board B's grammar: a 5 u iron glyph on a 3.6 u ash disc,
lit to the core on the one beat the payoff happened. Board I's sit in
one row on the chest under the shells, at 0.8 scale, 4 u under the body
centre, never in a ring round the body: the sprout (Boon), the scatter
(Explosive Growth), the cross (Spirit's Gift); the twin edges (Zeal),
the open link (Remedy), the column (Strength), the loop (Memories); the
funnel (Channeling), the open eye (Sight, against the shut eyes of
boards A and D), the double chevron (Haste). Weapon of Renewal's is the
return, a ring turned round to an arrowhead.

**The stack.** A Ritualist can wear five or six enchantments. The seat
holds **two shells**: the newest family at board B's r+3, outside the
team ring, and the family before it at r−4, inside the team ring, on
the body's dark disc. Three enchantments of one family are one shell.
A third family does not fit (below, measured): the oldest family gives
way on the seat, and the renderer's effect bar keeps it. Board B's own
shell takes a seat like a family. The row holds **three tags**, newest
last, for the enchantments whose family holds a seat. Nothing of the
stack passes r+8.

**The armed state (Spirit's Strength, Renewing Memories).** Board B's
braced rule: while the snapshot says the condition holds, the half
shell runs on past its link 6 u down the weapon side toward the hand,
its band thickens and its rim goes iron-lit. Never the core. It is a
state, read from `OnBodyFrame.worn`, never a payoff: nothing says the
+29 or the discount happened.

**The forming and the shed.** One cast for all ten: the shell forming.
Ash rises from the ground round the feet, up the body's sides, onto the
shoulders, and condenses there into the family's shape. No hand cast and
no chain. Board E's hand cast is the Ritualist's spell; the forming
tells an enchantment from a spell before it lands. The end is the plain
500 ms `onBody` end: the band crumbles off the shoulders and its ash
**falls** to a sprinkle at the feet. Both stay under r+8 by
construction: every forming flake is under its target on the arc, and
the shed only falls.

**The counted cleanse.** Board C's cleanse is flakes leaving the
shoulders. Board I counts them: one flake per condition the message
removed (`removed`, a count of events, never an amount), drifting out
level from alternate shoulders. Board C's own cleanse drifts upward and
passes r+8 from its first frame (measured below), so board I calls its
own counted version and leaves C's untouched.

**Weapon of Renewal** is board C's defensive weapon spell: the
steal-backs' plain bar across the blade at the hand and the one-link
cuff of a one-use spell, with the return as its tag. **Empowerment** is
board A's aura spirit: three stakes chained to the hem, with a mark of
its own, the raised chevrons, two chevrons stacked pointing up.

**The rule.** A payoff shows only when its event is in the message.
"If a spirit is near", "which creature set it off", "if she holds an
item" are the sim's. The board reads `energy`, a `healed` hit,
`removed`, a `damage` hit and the snapshot's `worn`, and draws nothing
when they are absent.

The palette is `SPIRIT`'s and nothing else: ash `#8a9088` over ash dark
`#4c524d` for the shells' bands, the beads and every flake; ash pale
`#c9cfc4` for the shells' rim and the dark-floor rims; iron `#222a24` and
iron lit `#b4cfae` for the half shell's link, the cuff, the stakes, the
tags' glyphs and the armed rim; green `#76c96f` and core `#eaffe4` the
renderer's, spent on a lit tag, a lit cuff, the climb and the gather's
point. Brass, gold, violet and the pale blue-white appear only in the
reads-apart rows, for the renderer's enchantment ring, the Monk's light,
the Mesmer's and Air's.

## The twelve

Numbers at rank 12.

| Row | Skill              | Type, target                 | Cost, cast, recharge | The work                                                                          | The payoff lit, or not                                                                   |
| --- | ------------------ | ---------------------------- | -------------------- | --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| 1   | Boon of Creation   | enchantment, self            | 10, 2 s, 45 s        | 51 s; each creature she makes, a 41 heal and 5 Energy to her                      | board C's climb on her `healed` hit; board F's gather on `energy`                        |
| 2   | Explosive Growth   | enchantment, self            | 5, 2 s, 45 s         | 51 s; each creature she makes, 56 to up to five foes within 81 of it              | board F's shard upright in each foe hit; no origin                                       |
| 3   | Spirit's Gift      | enchantment, self            | 10, 1 s, 45 s        | 60 s; each creature she makes, a 41 heal and a condition off allies within 81     | the climb on each `healed` hit; the counted cleanse on each `removed`                    |
| 4   | Wielder's Zeal     | enchantment, self, **elite** | 5, 1 s, 10 s         | 34 s; each weapon spell she casts at an ally, 4.2 Energy to her                   | the gather at her hand on `energy` (`energyOnly`)                                        |
| 5   | Wielder's Remedy   | enchantment, self            | 3, 1 s, 10 s         | 26 s; each such cast, two conditions off the ally                                 | the counted cleanse on the ally, one flake per `removed` (`removalHits`)                 |
| 6   | Spirit's Strength  | enchantment, self, **elite** | 5, 1 s, 20 s         | 51 s; +29 attack damage while she is under a weapon spell                         | none: the +29 is inside the blow, cut; the armed state on `worn`                         |
| 7   | Renewing Memories  | enchantment, self            | 5, 1 s, 20 s         | 17 s; weapon and item spells cost 29% less while she holds an item                | none: the discount is a cost, cut; the armed state on `worn`                             |
| 8   | Spirit Channeling  | enchantment, self, **elite** | 5, 1 s, 30 s         | 12 s, +5 Energy pips; 10.2 Energy on the cast if a spirit is within 350           | the gather on `energy` in the cast message; the pips are the renderer's                  |
| 9   | Sight Beyond Sight | enchantment, self            | 5, ¼ s, 15 s         | 17.6 s; Blind cannot land, and a Blind worn ends                                  | none: the refused Blind sends nothing, cut                                               |
| 9   | Ghostly Haste      | enchantment, self            | 10, 1 s, 20 s        | 25 s; spells recharge 25% faster when cast near a spirit                          | none: the recharge is the skill bar's; "near a spirit" banned                            |
| 10  | Weapon of Renewal  | weapon spell, single ally    | 5, 1 s, 10 s         | 17 s; the ally's next attack-skill hit gives it 6 Energy and ends it              | the gather at the **bearer's** hand on its rider message; the shed lit only if that came |
| 11  | Empowerment        | binding ritual               | 5, 3 s, 30 s         | a level-10 spirit 51 s; allies within 850 holding an item, +39 Health, +10 Energy | none on the allies: cut; the spirit's stance and mark                                    |

Catalog lines (the `id:` line of each skill): Boon of Creation
`catalog/ritualist.ts:1419`, Explosive Growth `:1454`, Spirit's Gift
`:1489`, Weapon of Renewal `:2513`, Spirit Channeling `:3311` (the
conditional Energy at `:3338-3349`, `atTwelve: 10.2` at `:3345`),
Empowerment `:3663` (the `bindingRitual({` call opens at `:3662`),
Spirit's Strength `:3786`, Renewing Memories `:3856`, Wielder's Zeal
`:4034`, Sight Beyond Sight `:4069`, Wielder's Remedy `:4103`, Ghostly
Haste `:4226`. The `bindingRitual` helper is `:4266-4302` (`type:
"binding-ritual"` at `:4281`, the summon at `:4300`). The statuses
(`statuses/ritualist.ts`): `boon-of-creation` `:242-266`,
`explosive-growth` `:269-296`, `spirits-gift` `:299-326`,
`weapon-of-renewal` `:706-717`, `spirit-channeling` `:859-862`,
`empowerment` `:959-966`, `spirits-strength` `:994-1009`,
`renewing-memories` `:1035-1057`, `wielders-zeal` `:1144-1162`,
`sight-beyond-sight` `:1164-1167`, `wielders-remedy` `:1170-1181`,
`ghostly-haste` `:1184-1187`.

**The cut is by `type`, and the count is 12.** 25 skills carry top-level
`attributeId: "ritualist.spawning-power"`: 10 `enchantment`s (3 elite),
1 `weapon-spell`, 1 `binding-ritual`, 6 `spell`s (2 elite), 2 `signet`s,
3 `item-spell`s and 2 `skill`s. Board H's "the enchantments and Weapon
of Renewal (12)" adds up to 11; the twelfth is Empowerment, the only
Spawning binding ritual, written through the `bindingRitual` helper so a
grep for `type: "binding-ritual"` misses it. Board A's list for board I
names it. All twelve have `projectile: undefined` and no `area`. Three
are elite; elite cinematics are out of scope.

Row by row:

- **Row 1, Boon of Creation.** The cast: the shell forming, the split
  shell taking shape. The land: one `cause: "skill"` message,
  `skill-used` and `status-applied` on her; once the status has an
  `onBody` look, the `status-applied` makes a `marked` hit on the caster
  (`combat-feedback.ts:406-408` has no caster exclusion), so the land
  plays at her feet, and the sprout lights in the row for the one frame.
  The payoff is its own message under `ritualist.boon-of-creation` from
  her, with no `skill-used`: board C's mend climb at her `healed` hit
  (`hitBounds`: she is a hit) and board F's gather at her hand on
  `energy` (`energyOnly` when the heal is missing, `casterBounds`).
  Full Health: no climb. Full Energy: no gather. Both full: no message.
  The spirit she just made stands in the panel as scenery: no field
  names it, and no line joins it to her. The trigger fires once per
  creature made and **skips pets** (`simulation.ts:2760-2762`); a minion
  counts as much as a spirit, so nothing on the look says "spirit". The
  end: the shed.
- **Row 2, Explosive Growth.** The same forming and the split shell, the
  scatter tag. The payoff, its own message under
  `ritualist.explosive-growth` from her: `damage` on each foe within 81
  of the new creature, up to five. Board F's shard stands upright in
  each foe hit, dropped in from straight over the body: it points at no
  creature, no urn and no struck foe, because the message does not say
  where the creature stood (target `"created"`, no `logsArea`, so no
  `area`, and `at` is the first hit's feet). `hitBounds` for the far
  foes. No foe near: no message. The sim says `lightning`; the type is
  not on the wire (`wire.ts:358-365`), so nothing is electric.
- **Row 3, Spirit's Gift.** The same forming and the split shell, the
  cross tag. The payoff, its own message from her: a heal and one
  condition off each ally within 81 of the new creature (her too, when
  she stands there). Board C's mend climb on each `healed` hit; the
  counted cleanse on each body with `removed`. An ally at full Health is
  only a removal: it makes a hit only with `removalHits`
  (`skill-signatures.ts:495`, `combat-feedback.ts:461-462`), and then
  the flake alone. `hitBounds`: two allies can be 160 apart.
- **Row 4, Wielder's Zeal.** The forming; the half shell, the twin
  edges. The payoff: she lays Vital Weapon on an ally, board B's lay and
  settle, the weapon spell's own message. Separately a message under
  `ritualist.wielders-zeal` from her with `energy-gain` on her only:
  `energy` true, no hit, `onCaster` false, so it plays only with
  `energyOnly` (`skill-signatures.ts:477`) at her hand with
  `casterBounds` (`:443`). Never paired with the weapon spell's cast by
  time. Full Energy: no message.
- **Row 5, Wielder's Remedy.** The forming; the half shell, the open
  link. The payoff: after her weapon spell's own message, a message
  under `ritualist.wielders-remedy` from her (parties `skill-target`)
  with `status-removed` on the ally the spell was cast on: no hit
  without `removalHits`; with it, the counted cleanse, one flake per
  removal (1 or 2). No conditions: no message, nothing drawn.
- **Row 6, Spirit's Strength.** The forming; the half shell, the column.
  With no weapon spell on her, the shell sits plain. While `worn` holds
  any `weapon-spell` category id (Weapon of Renewal on her own blade in
  the panel), the armed state: the band runs on past its link 6 u toward
  the hand, the rim iron-lit. The +29 joins the blow's `damage` and the
  float is the only place it shows: **cut**.
- **Row 7, Renewing Memories.** The forming; the half shell, the loop.
  While `worn` holds an `item` category status (board D's held urn,
  Protective Was Kaolai in the panel), the same armed state. The 29%
  discount is a cost with no event: **cut**. A held flag or relic is not
  a status and does not arm it, though the sim counts it as held
  (`simulation.ts:2426-2428`): the state then says nothing, and is under
  rather than over.
- **Row 8, Spirit Channeling.** The forming; the beaded shell, the
  funnel. The land on her marked hit. With a spirit of any team within
  earshot (350) and Energy to fill, the same cast message carries an
  `energy-gain` on her: board F's gather closes on her hand, drawn by
  the land's own art, with `casterBounds`. With a spirit standing near
  but no gather: she was full, `gainEnergy` sent nothing
  (`effects.ts:784-803`), and the look is right to say nothing. The +5
  pips are the renderer's Energy pips (`energyPips`, `wire.ts:841`).
  Which spirit counted: **cut**.
- **Row 9, Sight Beyond Sight and Ghostly Haste.** The forming, the
  beaded shell (the open eye, the double chevron), the shed. Nothing
  else. A Blind she already wore ends in the cast message
  (`status-expired` on her, which `signatureStrikeOf` does not read);
  Blind's own end plays. A Blind thrown at her later is refused: "Immune
  (#1455): it does not land, and there is nothing to say"
  (`effects.ts:1628-1631`): **cut**. Haste's 25% is applied inside the
  sim (`simulation.ts:6445-6449`) and sends nothing: the recharge is the
  skill bar's. No spirit lights, no earshot ring, no `minion` read.
- **Row 10, Weapon of Renewal.** The cast: board B's lay from her hand
  toward the ally's weapon hand, as board C2's `WEAPON_LAY`. The land:
  `status-applied` on the ally (`marked`), board C's plain bar settling
  across the blade at the hand, the one-link cuff shutting with the
  return lit. Worn 17 s. The payoff: the ally's attack skill hits;
  `applyRiders` pushes a message with the **attacker** as source
  (`weapon-attack.ts:1048`), so its caster is the bearer, with
  `energy-gain` on the bearer: `energy`, no hit. Board F's gather closes
  on the bearer's hand with `energyOnly` and `casterBounds`; never at the
  Ritualist. The end: `bearerHit`'s `status-expired` rides the attack
  skill's own message (`weapon-attack.ts:1256-1258`), so the end reads
  `spentBy`: the cuff springs and the tag falls, lit only when the
  bearer's own payoff came (below). A bearer at full Energy gets no
  payoff message, and the status still ends: an unlit shed.
- **Row 11, Empowerment.** The cast: board A's bind (`SPIRIT_BIND`, as
  `BINDING_RITUAL`), the chain laid to the ground ahead. The arrival:
  board A's, the figure condensing onto the three-stake aura stance, the
  raised chevrons lit as it lands. Standing 51 s, `behaviour: "idle"`,
  `attack: undefined`. Its `creature.aura` projects `empowerment` onto
  allies within 850 holding an item, with no `status-applied` and no
  `onBody`: nothing is drawn on them. The end: board A's wind.

## Reads apart

Row 13, at 1 px per unit:

- **The shells against each other, against Armor of Unfeeling, against a
  Monk enchantment and a weapon spell.** Six bodies: board B's unbroken
  arc, the split's two caps, the half's one side and link, the beads, the
  Monk's brass ring with light from above, Vital Weapon at the hand. Each
  family reads from board B's by where the band breaks; all four Spirit
  shells read from the Monk's by sitting on the body as ash, and from the
  weapon spell by their seat.
- **Worn several at once.** Three creation enchantments are one split
  shell and three tags. Two families nest (beads inside the half, the
  half inside the split, the split inside the beads), and their shapes
  stay whole at both seats. Three families: the seat holds two, the
  oldest gives way. Board B's shell with a family: board B's takes a
  seat like a family.
- **A shell against hex seats and a cuff, on one body.** Board H's yoke
  is an iron bar over the shoulders, the shell is ash on them; Binding
  Chains' stakes are round the feet; board C's guard and Renewal's cuff
  are at the hand. Ash on the shoulders, iron at the hand and on the
  ground: no two share a seat.
- **The measurement**, drawn as text in the fourth panel (below).

**Measured at game zoom.** From the kit's own numbers at 1 px per unit,
against the 4 px floor boards A to H found (a 2 to 3 px difference does
not read in game), the script fails the render if a family tell drops
under it:

| Tell                                   | At r+3   | At r−4   |
| -------------------------------------- | -------- | -------- |
| the split's crown gap, less the caps   | 9.54 px  | 4.89 px  |
| the half's bare off shoulder           | 22.44 px | 12.84 px |
| the clear gap between two beads        | 10.17 px | 4.85 px  |
| clear ring between the two seats' band | 4.1 px   |          |
| the armed run-on                       | 6 px     |          |

So **three shapes measure apart**, alone and two at once, and the worst
tell is the 4.1 px between the two seats. A third seat does not: at
r−10 the split's gap would be under 1 px and the ring to the second seat
3.6 px. Hence the cap of two shells. The tags and the marks are the
close read: their glyphs differ by single strokes about a unit wide, 1
to 2 px apart at game zoom, so **within a family the payoff carries the
skill**, and where a family has no payoff (Sight, Haste; Strength and
Memories but for the armed state) the effect bar does. The armed
state's 6 px run-on measures; its iron-lit rim alone (a value step, 1.4
px of thickening) would not, and is a close read.

Row 14, at 1 px per unit:

- **Weapon of Renewal's cuff** against the one-link cuffs, board C's
  three steal-backs (Remedy, Vengeful, Xinrae) and board B's Ghostly, and
  a two-link one (Warding). One link and the plain bar put it with the
  steal-backs; the return tells it from them as a 5 px glyph, a close
  read. At game zoom it shares their look, and its payoff carries it: a
  gather at the bearer's own hand, where theirs is a run along the
  ground from a foe. Against board B's six it is told by the bar across
  the blade, board C's rule.
- **Empowerment's mark** against the aura spirits: board A's Shelter
  (one chevron, the roof, the nearest), board C's Recuperation, board
  A's Restoration urn, board C's Life on its lidded urn, board F's Agony.
  The three-stake stance says "aura" at any zoom, and the urn and the
  lid tell Restoration and Life at any zoom. The raised chevrons are
  board A's 6 u glyph: one stroke from the roof, under the floor at game
  zoom, the name plate's to carry, as board A's eleven marks are.
- **Four ways shards reach several foes.** Explosive Growth: upright,
  pointing at nothing. Clamor of Souls (board H): straight out of a
  struck foe. A drop (board H): round a holder, the urn fallen. Air's
  Chain Lightning: a jagged pale bolt hopping foe to foe. Explosive
  Growth is told by having no origin at all.
- **The climbs, the cleanses and the gathers.** Boon's climb rises at
  her own feet with no hand fall, against board E's heal poured from the
  hand. Spirit's Gift's climb has no thread, against Recuperation's run
  along the ground from a spirit's feet (Rejuvenation's is the same
  thread). Wielder's Remedy's cleanse is the same flakes as board C2's
  Weapon of Remedy's, told by where they land: on the ally she cast on,
  beside her chain, against a bearer a foe struck, beside the hook cuff.
  Renewal's gather closes on an ally wearing the return; Spirit
  Channeling's on her, under the beads.

## The stack

Row 15: the card's four stacks.

- **Boon, Explosive Growth and Spirit's Gift worn; Empowerment bound
  beside two foes and a hurt ally.** One split shell, three tags. The
  bind and the arrival are Empowerment's own messages. The spirit's
  arrival is a creature made, so three trigger messages arrive in the
  same tick, each drawn by its own art: the climb and gather at her
  (Boon), the upright shards in the two foes (Growth), the climb and the
  cleanse on the ally (Gift). None is drawn from the new spirit: no
  field joins them to it.
- **Wielder's Zeal and Wielder's Remedy worn; Weapon of Renewal cast on a
  conditioned ally.** One half shell, two tags. The lay and the cuff
  settling are Renewal's message; Zeal's gather at her hand and
  Remedy's cleanse on the ally are two more. Later the ally's attack
  skill hits: the gather at the ally's hand (the rider, the bearer its
  caster) and the cuff's lit shed in the attack's message.
- **Spirit's Strength worn while Weapon of Renewal lands on her own
  blade.** `worn` now holds a weapon spell: the armed state turns on,
  the band running on past its link toward her hand. Her swings' floats
  are 29 bigger and nothing else marks it. When the cuff is spent, the
  armed state turns off with it.
- **Spirit Channeling cast with Sight Beyond Sight worn, a spirit in
  earshot, a Blind thrown at her.** One beaded shell, both tags; the
  gather at her hand on the cast message's `energy`; the Blind refused,
  no event, nothing drawn. The thrower's cast is the thrower's.

## Floors

Row 12: the kit (two shells and a tag row, a Renewal cuff with its
gather, the counted cleanse, an upright shard, Empowerment) on the four
shipped floors, rimmed ash on the dark two (#5289).

- **Heavenly ground `#e8dfc8`:** the shells' ash-dark band carries them
  on pale stone; the pale rim is lost there and not needed; the beads
  read as dark dots, the split as two dark caps. Iron is darker than any
  floor.
- **Wet sand `#878472`:** the risk, as on every Spirit board. Off the
  body the ash shares the sand's value, but the shells sit on the body's
  dark disc and the team ring, so their bands read against the body,
  not the floor: the one Spirit look the sand cannot take. The cleanse's
  flakes are carried by their dark centres.
- **Training ground `#353926`, rimmed:** the shells' pale rim keeps
  their outer edge off the floor; the cleanse's and the gather's flakes
  take the #5289 rim; the beads keep their pale halo.
- **Hall `#3a3834`, rimmed:** the darkest shipped floor. The shells read
  against the body inside and the pale rim outside; the cuff and the
  half shell's link by their lit edges; the upright shard by its pale
  core edge. The renderer's rimmed flag carries the rest.

## Reduced motion

Row 16: every beat is its last frame. Nothing forms, crumbles, falls or
drifts.

- **A shell:** on the shoulders the frame the status lands and gone the
  frame it ends, no forming and no crumble; the tag's one lit frame is
  kept. The worn look is a still already, so the shells lose nothing.
  The armed state switches, it never grows.
- **A payoff:** the climb drawn settled, each cleanse flake at its end,
  each shard standing, the gather's ring closed on the hand, all in the
  frame the message arrives.
- **Weapon of Renewal:** the lay laid whole, the bar and the cuff seated
  without the settle, the gather closed at the bearer's hand, the cuff
  open at once on the end, lit or not as the payoff said.
- **Empowerment:** board A's still, the bind laid whole and the spirit
  standing on its stakes with its mark; gone at once with its pile at
  the end.

## For the renderer

Checked against `origin/main`: game-core,
`packages/game-session/src/wire.ts`, and in `apps/web/src/render/`
`combat-feedback.ts` and `skill-signatures.ts` (hooks `cast`, `impact`,
`onBody`; no `projectile`, which none of the twelve has, and no
`groundPulse` or `groundAura`, which none needs). The rules:

- Every look keys on a frame field or a snapshot, never on time and
  never on an amount.
- No look pairs two messages by time. A creation trigger and the cast
  that made the creature, Renewal's payoff and the hit that spent it,
  Zeal's or Remedy's message and the weapon spell's cast are separate
  messages.
- "If a spirit is near" and "which creature set it off" are never
  computed on the client (below).
- The study adds no wire field. Web-only plumbing that reads wire
  events and snapshot fields is fine.
- No amount drives a look. Boon's 41 and 5; Explosive Growth's 56 and
  its five-foe cap; Spirit's Gift's 41; Zeal's 4.2; Remedy's 2;
  Strength's +29; Memories' 29%; Channeling's 10.2 and +5 pips; Haste's
  25%; Renewal's 6; Empowerment's +39 and +10; and every duration belong
  to the bars, the pips and the floats. `healedFor` and `removed` never
  scale anything; a flake per removed condition is a count of events,
  board C's rule.

**On `origin/main` today.** None of the twelve has a signature:
`signatures/ritualist.ts` holds board A's twelve, board B's eleven (B1's
six weapon spells, B2's five in `spirit-hexes.ts`, including
`ARMOR_OF_UNFEELING` at `:413` with its `castType` read `braced` at
`:365-367`), board C1's five and board C2's seven (`guardSpell`,
`spirit-guards.ts:386`; `GuardKind`, `spirit-guard-vocab.ts:49-50`).
None of the twelve ids appears under `render/` except their twelve
status icons (`status-icons.ts:203`, `:238-240`, `:644`, `:711`,
`:734`, `:736`, `:758`, `:762-764`). Every one plays the generic cast and
impact: `signatureStrikeOf` returns `undefined` for a skill with no
signature (`combat-feedback.ts:321-323`). Empowerment's spirit draws as the
bare figure of #4428: `SPIRIT_KINDS` (`spirit-vocab.ts:77-96`) has no
`ritualist.empowerment`, so `paintSpiritGround` draws only the pile, no
stance (`spirit-bindings.ts:271-274`), and `paintSpiritMark` draws
nothing (`:285-288`). Board B's `shell`, board C's guard cuff, `mend` and
cleanse are on main; board F's `gather` and shard are not (F1 #5635).

**"If a spirit is near" is never computed on the client.** Spirit
Channeling tests `caster-spirit-within` (`effects.ts:3512-3515`). Ghostly
Haste's 25% is applied inside the sim (`simulation.ts:6445-6449`) and
sends nothing. `OnBodyFrame.minion` (the frame field at
`skill-signatures.ts:587-590`, asked for by `wantsMinion` on `OnBodyArt`
at `:617`, found by `closestMinion` at `:237-255`) finds the nearest
living creature the body owns; reading it to light Ghostly Haste or
Spirit Channeling copies the sim. **Banned.** The look keys on the
event: `energy` (Channeling, Boon, Zeal, Renewal), a `healed` hit (Boon
on the caster, Gift on allies), `removed` (Gift, Remedy), `damage`
(Explosive Growth). The event can be missing although the condition
held: `gainEnergy` sends nothing to a full caster (`effects.ts:784-803`)
and a heal at full Health sends nothing. Then the look says nothing, and
that is true.

**"Which creature set it off" is not on the wire.** A creation trigger
fires from `fireCreationTriggers` (`triggers.ts:252-261`) once per
creature made (`simulation.ts:2760-2762`, pets skipped), its parties
`created` with `caster: bearer` (`triggers.ts:449-450`), logged by
`#logFired` (`simulation.ts:7212-7225`) as a `cause: "skill"` message
under the enchantment's id with the Ritualist as source, which `wire.ts`
turns into `casterId` (`:501`). There is no `skill-used` and no `area`:
`areaRound` logs one only for `target: "bearer"` with `logsArea`
(`triggers.ts:680-695`), and Growth's and Gift's target is `"created"`.
Pairing the message with a spirit that appeared in the same tick is a
timing join: **cut**. The creature may be a minion: the look never says
"spirit". A centre would be a one-line `areaRound` change for
`"created"` targets in game-core; the study recommends **not asking**.

**Five payoffs have no event, and are cut:**

- **Spirit's Strength's +29** is inside the blow's `damage` amount.
- **Renewing Memories' discount** is a cost.
- **Ghostly Haste's faster recharge** is the skill bar's.
- **Sight Beyond Sight's refused Blind** sends nothing
  (`effects.ts:1628-1631`).
- **Empowerment's bonus** is projected by the aura walk
  (`simulation.ts:3588-3612`, `onlyWhileHoldingItem` at `:3600`) with no
  `status-applied`; `ownStatusesOf` walks a ground effect's `act.aura`
  and `effects` but not `summon.creature.aura`
  (`skill-signatures.ts:806-838`), so no `onBody` maps to `empowerment`
  either. As board A cut its aura spirits' worn marks. The bigger bars
  are the renderer's.

**A state is not a payoff.** Spirit's Strength's and Renewing Memories'
armed state reads `OnBodyFrame.worn` through the catalog: any
`weapon-spell` category for Strength, any `item` for Memories. That is
board B's precedent (Brutal's suppressed state, Armor of Unfeeling's
`braced` on `castType`): a real snapshot field, web-only. `worn` carries
every status id on the actor (`arena-scene.ts:6337`, `:6363`), an item
status included unless the wire's status cap drops it (`wire.ts:126-138`),
and the frame is built only for an actor wearing some `onBody` status
(`arena-scene.ts:6314-6319`), which the shell itself is.

**How the work arrives:**

- **No flight, no area.** All twelve have `projectile: undefined` and
  `area: undefined`.
- **A self cast** is one `cause: "skill"` message: `skill-used` on the
  caster (`onCaster` true), `status-applied` on the caster. Once the
  status has an `onBody` look, that sets `marked` on the caster's own hit
  (`combat-feedback.ts:406-408`: no caster exclusion), so `hits` is not
  empty, `playsAtCaster` is false (`:222-230`), `at` is the caster's
  feet and `hitBounds(at)` applies (`skill-signatures.ts:764`, `:776`).
  Without one, the status makes no hit (`:409-411` excludes the caster)
  and the strike plays at the caster through `playsAtCaster`. Recommend
  no `emptyTarget` on the board (`skill-signatures.ts:471`).
- **A trigger's payoff** is its own `cause: "skill"` message under the
  status's skill id, with no `skill-used`, so `onCaster` is false. An
  Energy-only payoff (Zeal; Boon at full Health) plays only with
  `energyOnly` (`:477`). A removal-only payoff (Remedy; Gift on a
  full-Health ally) makes a hit only with `removalHits` (`:495`,
  `combat-feedback.ts:461-462`); without it, Remedy's message plays
  nowhere.
- **Weapon of Renewal's payoff** is a rider: `applyRiders`
  (`weapon-attack.ts:1003-1051`) pushes `{ sourceId: attacker.id,
skillId: rider.skillId, events }` at `:1048`. The riders run before
  `bearerHit` (`:1764` then `:1778` for an attack skill; `:1474` then
  `:1487` for a plain swing), so the status is still on when the rider
  fires. The message's caster is the bearer, `energy-gain` on the bearer:
  `energy`, no hit, played at the bearer's hand with `energyOnly` and
  `casterBounds`. The end is `bearerHit`'s `status-expired`
  (`:1256-1258`) inside the attack skill's own message, which
  `SpentEnds.add` (`guard-beats.ts:162-171`) records as `spentBy` (the
  attack skill's id) for 0.5 s (`skill-signatures.ts:577`).
- **Hits and counts** (`combat-feedback.ts`): a `heal` makes a hit with
  `healed` +1 (`:391-394`), **on the caster too**; a `damage` a hit with
  `damage` +1 (`:370-374`); an `energy-gain` on the caster sets
  `energy` (`:419-420`); a `status-removed` counts `removed` on a body
  already hit (`:461-469`). A tick's entry with no events is dropped
  (`wire.ts:496-498`).
- **Spirit fields on the frame.** `ImpactFrame`
  (`skill-signatures.ts:365-428`) has no field for a created creature or
  a nearby spirit. `spent`/`spentBounds` (#5408) is for board J's spells
  that spend a spirit. The spirit's own body is keyed by
  `creatureSkillId` (`spirit-bindings.ts:371-413`) into `SPIRIT_KINDS`:
  Empowerment's stance and mark go there, the one spirit-keyed look on
  the board.

**Per skill:**

| Skill              | What the sim does                                                                 | What the look can read                                                                                                       | The look, and the flag                                                                                                                             |
| ------------------ | --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Boon of Creation   | status 51 s; per creature made, a 41 heal and 5 Energy on her                     | cast: `marked` on her. Payoff: a message from her under the skill id, a `healed` hit on her and/or `energy`; both full, none | split shell, end. Climb on her hit (`hitBounds`), gather on `energy` (`energyOnly`, `casterBounds`). Which creature: **cut**                       |
| Explosive Growth   | status 51 s; per creature made, 56 to up to 5 foes within 81 of it                | payoff: a message from her, `damage` per foe hit, no `area`, no `skill-used`; no foe near, none                              | split shell, end. Board F's shard upright in each hit (`hitBounds`). No ring, no origin: **cut** (no field); no `areaRound` change asked           |
| Spirit's Gift      | status 60 s; per creature made, a 41 heal and 1 condition off allies within 81    | payoff: a message from her, `healed` hits (her too) and `removed`                                                            | split shell, end. Climb per `healed` hit, the counted cleanse per `removed`, with `removalHits` and `hitBounds`                                    |
| Wielder's Zeal     | status 34 s; per weapon spell at an ally (herself too), 4.2 Energy to her         | payoff: a message from her, `energy-gain` on her only                                                                        | half shell, end, gather with `energyOnly` and `casterBounds`                                                                                       |
| Wielder's Remedy   | status 26 s; per such cast, 2 conditions off the ally (parties `skill-target`)    | payoff: a message from her, `status-removed` on the ally; none without conditions                                            | half shell, end. The counted cleanse on the ally with `removalHits`                                                                                |
| Spirit's Strength  | status 51 s; +29 attack damage while under a weapon spell                         | worn: the status, and `worn` for a `weapon-spell` id. The +29: inside `damage`                                               | half shell, end. Armed state on `worn`. The +29: **cut**                                                                                           |
| Renewing Memories  | status 17 s; weapon and item spells cost 29% less while holding an item           | worn: the status, and `worn` for an `item` id. The discount: nothing                                                         | half shell, end. Armed state on `worn`. The discount: **cut**                                                                                      |
| Spirit Channeling  | status 12 s, +5 pips; 10.2 Energy on the cast if a spirit is within 350           | cast: `marked`, `energy` only when the condition held and she was not full. Pips: `energyPips`                               | beaded shell, end, gather on `energy` in the cast message. Which spirit: **cut**. The pips are the renderer's                                      |
| Sight Beyond Sight | status 17.6 s; Blind cannot land, and a Blind worn ends                           | cast: `marked`. A refused Blind: nothing                                                                                     | beaded shell, end. The refusal: **cut**                                                                                                            |
| Ghostly Haste      | status 25 s; spells recharge 25% faster when cast within earshot of a spirit      | cast: `marked`. Nothing else                                                                                                 | beaded shell, end. "Near a spirit": **banned**                                                                                                     |
| Weapon of Renewal  | status 17 s on an ally; its next attack-skill hit gives it 6 Energy and ends it   | cast: `skill-used` on the ally, `marked`. Payoff: a rider message, the bearer its caster, `energy` only. End: `spentBy`      | lay, board C's bar and one-link cuff with the return, worn, gather at the bearer's hand (`energyOnly`, `casterBounds`), the shed, lit only if paid |
| Empowerment        | a level-10 spirit 51 s; allies within 850 holding an item, +39 Health, +10 Energy | cast: board A's bind. The spirit: a `binding-spirit` with `creatureSkillId` `ritualist.empowerment`. Bonus: no event         | `SPIRIT_BIND`; a `SPIRIT_KINDS` entry, aura stance and the raised chevrons. The bonus: **cut**                                                     |

**Known, checked** (the card's list):

- A creation trigger's message reaches the wire as `cause: "skill"`
  under the enchantment's id with the Ritualist as `casterId`
  (`fireCreationTriggers` → `fire` returns that id, `triggers.ts:665-669`
  → `#logFired`, `simulation.ts:7217` → `wire.ts:501`). Today
  `signatureStrikeOf` hands it to nothing, because none of the twelve has
  a signature; once one exists, it hands it to that enchantment's
  `impact` art.
- Explosive Growth's and Spirit's Gift's messages carry no `area`
  (`areaRound` returns `undefined`, `triggers.ts:689-693`), so `at` is
  the first hit's feet (`arena-scene.ts:5335-5338`): for Explosive
  Growth the first foe struck, not the creature.
- Weapon of Renewal's rider fires before `bearerHit` ends the status
  (the spent list is added at `weapon-attack.ts:1017`, the loop
  `:1017-1050`), and the attack message's `status-expired` sets `spentBy`
  on the ally's end; it has no effect today only because Renewal has no
  `onBody`.
- A self-enchantment's `status-applied` on the caster makes a `marked`
  hit once its `onBody` exists: `at` becomes her feet and `hitBounds`
  applies instead of `casterBounds`.
- `worn` carries an item status's id while ashes are held, within the
  three limits above (the wire cap, an `onBody` status worn, flags and
  relics not statuses).
- Empowerment's spirit, absent from `SPIRIT_KINDS`, draws the figure
  (`arena-scene.ts:4605`) with no stance and no mark.

**The card's line references, corrected.** Most were right. These were
not: Empowerment's `bindingRitual({` call opens at `catalog:3662` (its
`id:` at `:3663`); the helper runs `:4266-4302`, not `:4266-4281`;
`simulation.ts:2704-2705` are doc comments, and the creation triggers
fire only at `:2760-2762`; Ghostly Haste's expression is
`simulation.ts:6445-6449`; `#logFired`'s push is `:7212-7225` but the
method runs on; `areaRound` is `triggers.ts:680-695` (its comment
`:674-679`); the spent list in `applyRiders` starts at
`weapon-attack.ts:1017`; the `status-removed` loop is
`combat-feedback.ts:461-469` (`:470-478` is the `drained` loop);
`closestMinion` is `skill-signatures.ts:237-255`; and `:587-590` is the
`minion` field on `OnBodyFrame`, while `wantsMinion` is at `:617` on
`OnBodyArt`.

**Needs the developer, on their own card:** the signature hooks for the
twelve; `casterBounds`, `hitBounds`, `energyOnly` and `removalHits` on
the arts; the shell kit as a web export (the three families, the stack,
the tags, the armed state); the `SPIRIT_KINDS` entry for Empowerment and
a new `GuardKind` for Renewal; the `worn` reads; the lit shed's join
(below); any `areaRound` change for `"created"` targets (the study
recommends none); the aura walk for `creature.aura` (cut here); any wire
field.

## Decisions

The card's recommendations, taken:

- **Nothing new is invented.** Every look is an earlier board's shape:
  board B's shell and lay, board C's guard, mend and cleanse, board A's
  bind and stance, board F's gather and shard.
- **One seat, three family shapes, never a hue.** The split, the half
  and the beaded shell measure apart at game zoom (worst 4.85 px within
  a shape, 4.1 px between seats, against the 4 px floor). Within a
  family the skills share the shell; the tag is the close read and the
  payoff the far one.
- **The stack is two shells and three tags**, on the one seat, under
  r+8, never a ring of tags round the body. Measured: a third seat does
  not read.
- **One cast for all ten: the shell forming.** Board E's hand cast stays
  the Ritualist's spell; the forming says "enchantment" before it lands.
  Board B's lay for Renewal and board A's bind for Empowerment, reused.
- **The creation payoffs are drawn where the message's hits are, never
  from the new creature.** No `areaRound` change asked. Explosive
  Growth's shards stand upright, pointing at nothing.
- **The armed state is recommended**: the 6 u run-on measures, and it is
  a state on `worn`, not a payoff.
- **No spirit lights, no earshot ring, no `minion` read** for Ghostly
  Haste and Spirit Channeling.
- **The five no-event payoffs are cut**: Strength's +29, Memories'
  discount, Haste's recharge, the refused Blind and Empowerment's bonus.
- **Weapon of Renewal is board C's one-link cuff and plain bar with the
  return**, its gather at the bearer's hand on its own message, never at
  the Ritualist.
- **Empowerment is board A's aura stance with the raised chevrons.** No
  worn look on the holders.
- **The cleanse is counted and kept level**, one flake per removal,
  under r+8; board C's own cleanse is untouched.
- **No `emptyTarget` on the board.**

## Open points

- **The lit shed on Weapon of Renewal.** The end (`spentBy`, in the
  attack's message) and the payoff (the rider message, the same tick)
  are two messages; lighting the shed only when the payoff came needs a
  join from real fields, for example the rider message's `energy` on the
  same bearer under `ritualist.weapon-of-renewal` recorded beside
  `SpentEnds`. If the developer cannot make it without a timing guess,
  the shed stays unlit, as board C2's steal-backs end, and the gather
  already said the Energy came.
- **Board C's guard-cuff tag at r+8.** Board C's cuff geometry lifts the
  tag 2.45 u past the bar line when the bearer faces up and to the left
  (225°). Renewal's tag is held under board F's `TAG_CEIL`; the script
  measures both and fails on Renewal's. Board C2's seven may want the
  same clamp, on its own card.
- **Earlier boards' calls at r+8.** Board C's cleanse passes the bar
  line from its first frame (0.73 u) and far past it spent; board C's
  mend core reaches 0.2 u over at the top of its climb; board F's gather
  ring starts 4.2 u over. Board I calls the mend and the gather as they
  are, and its own counted cleanse; the earlier boards' slices decide
  theirs.
- **Three families worn at once.** The oldest gives way on the seat.
  The slice may prefer to keep the creation shell (whose payoffs are
  the board's busiest) over the plain one; either is honest, since the
  effect bar keeps every enchantment.
- **The half shell's side.** The kit takes the weapon side from the
  renderer's weapon hand; a body facing straight up or down picks the
  right side. If the slice finds the half shell crossing the blade at
  some facing, the fallback is to shorten `HALF_SPAN` toward 70°, never
  to move the shell off the shoulders.

## Slices

The board cuts in three by what the developer touches, as the card
suggested; the measurement does not change it:

- **I1, the shell and the quiet ones** (Spirit Channeling, Sight Beyond
  Sight, Ghostly Haste, Spirit's Strength, Renewing Memories: 5). Board
  B's shell as a web export with the three families, the stack, the
  tags and the armed state. The forming, the settle and the shed.
  Channeling's gather on `energy` with `casterBounds`. Strength's and
  Memories' armed state on `worn`. Comes after F1 (#5635, `gather`).
  Lane: the Ritualist signature table (`signatures/ritualist.ts`).
- **I2, the creation triggers and the spirit** (Boon of Creation,
  Explosive Growth, Spirit's Gift, Empowerment: 4). Their shells on I1's
  kit. Boon's climb and gather (`energyOnly`, `hitBounds`). Explosive
  Growth's upright shards with `hitBounds`. Gift's climb and counted
  cleanse with `removalHits`. Empowerment's `SPIRIT_KINDS` entry and
  `SPIRIT_BIND`. Comes after I1 (the same file) and F1 (the shard).
- **I3, the weapon-spell hands** (Weapon of Renewal, Wielder's Zeal,
  Wielder's Remedy: 3). Renewal on board C2's `guardSpell` with a new
  `GuardKind` and the return, its gather at the bearer with `energyOnly`
  and `casterBounds`, its shed on `spentBy` (lit only with a real join).
  Zeal's gather. Remedy's counted cleanse with `removalHits`. Comes after
  I1 (the same file).

## Out of scope

The earlier boards, whose kits this board imports as they are: A
(#5478, PR #5509), B (#5514, PR #5543), C (#5559, PR #5565), D (#5575,
PR #5580), E (#5598, PR #5611), F (#5620, PR #5625), G (#5633, PR #5639)
and H (#5644, PR #5653). The rest of the Ritualist by the plan's cut:

- **Spawning Power board J:** the rest (13): Rupture Soul, Spirit to
  Flesh, Feast of Souls, Doom, Consume Soul, Reclaim Essence, Signet of
  Creation, Signet of Binding, Energetic Was Lee Sa, Attuned Was
  Songkai, Anguished Was Lingwah, Ritual Lord, Soul Twisting. The three
  "Was" items take board D's urn and board H's lid rule as they are.

Elite cinematics, mechanics, sound and intent are out of scope, and so
is game code. The developer's, on their own cards: the signature hooks;
`casterBounds`, `hitBounds`, `energyOnly` and `removalHits` on the arts;
the `SPIRIT_KINDS` and `GuardKind` entries; the `worn` reads; any
`areaRound` change for `"created"` targets; the aura walk for
`creature.aura`; any wire field.
