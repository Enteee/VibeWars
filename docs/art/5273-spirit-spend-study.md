# Spawning Power, the rest: signature study (Ritualist slice, board J)

The tenth and last Ritualist slice of the signature visuals epic
(#5273), board J of the ten the Ritualist plan cuts, and the second of
two in Spawning Power: the four spells that spend spirits (Rupture Soul,
Spirit to Flesh, Feast of Souls, Reclaim Essence), the two spells at a
foe (Consume Soul, Doom), the two signets (Signet of Creation, Signet of
Binding), the three "Was" item spells (Energetic, Attuned and Anguished
Was) and the two elite skills that arm the next binding ritual (Ritual
Lord, Soul Twisting). Board I had the Ritualist working on herself.
Board J is **what is left**.

The whole board is one idea: **nothing new is invented: a spirit spent
is board A's wind where it stood, and what the spending pays is an
earlier board's shape at the hit the message names.** The wind already
plays when any binding spirit leaves the snapshot, for whatever reason
(`arena-scene.ts:4593-4600`). The spending spells add only their
payoff: board F's shard in a foe (Rupture Soul), board C's `mend` climb
on a `healed` hit (Spirit to Flesh, Feast of Souls), board F's `gather`
on `energy` (Reclaim Essence, Signet of Creation, Energetic Was's drop),
and one beat of their own at `spent`. Consume Soul is board D's take and
board F's shard; Doom is board G's hand strike; Signet of Binding is
board A's chain laid to a foe's spirit and board E's price; the three
urns are board D's with three new lids by board H's rule. What a spirit,
a creature count, a recharging ritual or a held item adds shows only as
the event it put in the message, never as spirits counted on the client,
as on boards E, G, H and I.

Board J on one sheet: `scripts/assets/5273-spirit-spend-study.mjs`
draws `5273-spirit-spend-study.png` (1076 by 7450, 3.01 MiB) with the
kit in `scripts/assets/spirit-spend-vocab.mjs`. That kit imports board
I's `spirit-gift-vocab.mjs`, and through it boards H, G, F, E, D, C, B
and A, as each board imports the last. It adds on top: `SPEND_ITEMS`,
`SPEND_CROWNS`, `LORDS`, `SPENT_R0`, `SPENT_R`, `SPENT_RY`, `LEAD_LEN`,
`TWIST_R`, `HAND_LINK`, `TWIST_CEIL`, `spendTag`, `spendLid`,
`heldSpend`, `castSpend`, `dropSpend`, `spentRing`, `lordHand`, `lead`,
`twist`, `lordTell`, `lordForm`, `lordEnd` and `bindTo`. **No earlier kit
is touched**: board D's `ITEMS` and `CROWN` and board H's `REST_ITEMS`
and `REST_CROWNS` are typed to their own sets, so the three items live
in the new kit and stand on D's base through `lidBase`, every crown
under D's clamp (the kit throws if one is not). Board A's `depart`,
`chain`, `stake`, `bind` and `ashBlind`, board C's `mend`, board D's
`heldUrn` seat, `ashIn`, `ashOut` and `take`, board E's `handCast` and
`price`, board F's `shardIn` and `gather` and board G's `handStrike` are
called as they are, and nothing recolours a board A to I look.

The sheet's rows:

- row 0, the family;
- rows 1 to 12, the thirteen skills at 1.4 px per unit, four beats each
  (the cast; the land or the payoff; the payoff or a case; the end, or
  not). Attuned and Anguished Was, whose drops pay nothing, share row 10;
- row 13, the floors;
- rows 14 and 15, reads apart at 1 px per unit;
- rows 16 and 17, the stack, at 1.2 px per unit;
- row 18, the reduced-motion stills.

Numbers are the catalog's at rank 12
(`packages/game-core/src/skills/catalog/ritualist.ts`,
`skills/statuses/ritualist.ts`), checked on `origin/main`.

![Spirit spend study](5273-spirit-spend-study.png)

## Family language

Everything is boards A to I's: the grey-green ash, the iron, the core
tone spent only on the beat the payoff happened, nothing over r+8.
Board J adds one beat, three lids and their tags, two worn tells and one
chain.

**The spend.** One beat at `spent`, the point where the spent spirit
stood, drawn by the spell and not by the spirit's leaving: a core flash
at its feet over the first half, and a flat ring of ash flung out along
the ground, from just outside the spirit's 12.5 u plate (15 u) to 26 u,
foreshortened to 0.42, flakes riding the ring. Board A's wind rises off
the same spot either way: it is the renderer's, for any binding spirit
that leaves the snapshot. The spend goes **level and out, never up**,
so it reads apart from the wind (up and away) and from board F's blown
lid (an urn's lid thrown off, ash up out of the mouth, shards flying
level). `spent` is one point, so there is **at most one spend per
message**: Feast of Souls and Reclaim Essence, which can destroy several
spirits, draw the last one's (`spentId`), and the others show only as
their winds.

**The three lids.** Board D set the held-ashes language: one urn in the
off hand, told by lid and tag, never by hue; the drop at the hand, the
ash where the message says. Board H stood three lids of its own on D's
base. Board J does the same, each crown under D's tallest (the knot's
4.25 urn units), so D's seat clamp holds unchanged:

- **The pip (Energetic Was Lee Sa):** a slim post with a round ball on
  it, 4.0 urn units. Energetic gives Energy pips.
- **The tuning fork (Attuned Was Songkai):** a short stem and two prongs
  up from a bridge, 3.75 units. Attuned.
- **The crossed stakes (Anguished Was Lingwah):** two hex pins crossed
  over the lid, a head on each upper end, 3.6 units. Its spells are the
  Ritualist's hexes.

The tag on the body side repeats the lid as a 5 u glyph (a ball on a
post, a U on a stem, an X with two heads), as D's and H's do, so the
close read and the far read agree.

**The lord tells.** Ritual Lord and Soul Twisting are `skill-effect`
statuses, not enchantments: they cannot be stripped, so they never wear
board I's shell (ash on the shoulders), nor a Monk enchantment's ring
and light, nor a hex seat. They wear board A's iron **at the casting
hand** (board E's clamped `castHand` toward the facing), held, never
laid:

- **The lead (Ritual Lord):** the hand link, a 1.6 u iron ring, and two
  links hanging straight from it, 5.5 u, a small iron weight at the end.
  It hangs free and never reaches the ground.
- **The twist (Soul Twisting):** a loop of four links turned round the
  casting hand, 3 u from the hand to the links' middle, closed, nothing
  hanging.

Both condense from board E's hand-cast ash and light once on the land.
The end that `spentBy` reads lays the chain from the hand to the ground
ahead, taut, the core on the hand link: spent by a use. The plain 500 ms
`onBody` end drops the links loose at the feet, unlit: ran out.

**The chain to a spirit (Signet of Binding).** Board A's bind aimed at a
body: the chain laid link by link from the hand to a standing spirit's
feet (a link every 6 u, so a long lay stays a chain), a stake driven
there and the core on the last link. Board A's bind lays its chain to an
empty spot ahead, and board B's lay ends at an ally's weapon hand.

**The rule.** A payoff shows only when its event is in the message.
"How many spirits", "how many creatures", "how many rituals recharging"
and "if a spirit died" are the sim's. The board reads a `damage` hit, a
`healed` hit, `energy`, `casterPaid`, `spent`, `emptyTarget` with
`targeted`, the snapshot's `worn` and `team`, and `spentBy`, and draws
nothing when they are absent.

The palette is `SPIRIT`'s and nothing else: ash `#8a9088` over ash dark
`#4c524d` for the spend's ring, the flakes and the urns; ash pale
`#c9cfc4` for the dark-floor rims; iron `#222a24` and iron lit `#b4cfae`
for the lids, the lead, the twist, the chain, the stakes and the tags'
glyphs; green `#76c96f` and core `#eaffe4` the renderer's, spent on the
spend's flash, a lit tag, a lit tell, the climb and the gather's point.
Violet and the pale blue-white appear only for the renderer's hex arc
and in the reads-apart rows, for Air.

## The thirteen

Numbers at rank 12.

| Row | Skill                 | Type, target                 | Cost, cast, recharge | The work                                                                            | The payoff lit, or not                                                                      |
| --- | --------------------- | ---------------------------- | -------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| 1   | Rupture Soul          | spell, allied spirit         | 10, ¾ s, 5 s         | 122 and Blind 10.2 s to every foe within 81 of the spirit; the spirit destroyed     | board F's shard and board A's ash blind in each foe hit; the spend at `spent`; no foe, none |
| 2   | Spirit to Flesh       | spell, allied spirit, touch  | 10, ¾ s, 15 s        | a 198 heal to allies within 81 of her, her too; the spirit destroyed                | board C's climb on each `healed` hit; the spend at `spent`; no ring                         |
| 3   | Feast of Souls        | spell, self                  | 5, ¼ s, 10 s         | allied spirits within 81 destroyed; a 90 heal per spirit to every party member      | the climb on each `healed` hit, any distance; one spend at most                             |
| 4   | Reclaim Essence       | spell, self, **elite**       | 5, 1 s, 30 s         | all her spirits destroyed; if one died, 17 Energy and her binding rituals recharged | board F's gather on `energy`; one spend at most; the recharges cut                          |
| 5   | Consume Soul          | spell, single foe, **elite** | 5, 1 s, 5 s          | 57 stolen from the foe; 105 to foe creatures within 350 of it                       | board D's take on the foe, the climb on her `healed` hit, board F's shard in each creature  |
| 6   | Doom                  | spell, single foe            | 10, 1 s, 8 s         | 50 per binding ritual of hers recharging, max 135; none, no damage                  | board G's hand strike on the `damage` hit; none, nothing                                    |
| 7   | Signet of Creation    | signet, self                 | 0, 1 s, 20 s         | 4 Energy per own creature within 350, max 10.2                                      | board F's gather on `energy`; none near or full, nothing                                    |
| 8   | Signet of Binding     | signet, enemy spirit         | 0, 2 s, 15 s         | she loses 80 Health (`sacrifice`) and takes control of the spirit; 50% fail < 5     | the chain to the spirit on `emptyTarget` + `targeted`; board E's price on `casterPaid`      |
| 9   | Energetic Was Lee Sa  | item spell, self             | 10, 2 s, 20 s        | held 13 s, +2 Energy pips; 8 Energy on the end                                      | the urn worn; board F's gather at the holder on its drop message's `energy`; lit on `paid`  |
| 10  | Attuned Was Songkai   | item spell, self, **elite**  | 10, 1½ s, 30 s       | held 45 s; spells and binding rituals 41% cheaper                                   | the urn worn; the drop unlit; the discount cut                                              |
| 10  | Anguished Was Lingwah | item spell, self             | 5, 1½ s, 30 s        | held 50 s; Ritualist hexes 4.2 cheaper, 50% longer; on the end, hexes recharged     | the urn worn; the drop unlit; the recharge sends nothing, cut                               |
| 11  | Ritual Lord           | skill, self, **elite**       | 0, none, 45 s        | 2% Health; 29 s: +4 to the next skill, a binding ritual 50% faster, own reset       | board E's price on `casterPaid`; the lead worn; its end on `spentBy`; the boosts cut        |
| 12  | Soul Twisting         | skill, self, **elite**       | 5, none, 15 s        | 37 s: binding rituals 15 cheaper (floor 5) and 45% faster, for 2.6 uses             | the twist worn; its end on `spentBy` or plain; the discounts cut                            |

Catalog lines (the `id:` line of each skill): Rupture Soul
`catalog/ritualist.ts:839`, Spirit to Flesh `:893`, Feast of Souls
`:1018`, Consume Soul `:1056`, Signet of Creation `:1516`, Energetic Was
Lee Sa `:1731`, Ritual Lord `:2815`, Signet of Binding `:2853`, Doom
`:3381`, Soul Twisting `:3696`, Attuned Was Songkai `:3822`, Anguished
Was Lingwah `:3895`, Reclaim Essence `:3930`. The statuses
(`statuses/ritualist.ts`): `energetic-was-lee-sa` `:439-450`,
`ritual-lord` `:770-787`, `soul-twisting` `:970-985`,
`attuned-was-songkai` `:1012-1032`, `anguished-was-lingwah`
`:1061-1082`.

**The cut is by `type`, and the count is 13.** 25 skills carry top-level
`attributeId: "ritualist.spawning-power"`: 10 `enchantment`s, 1
`weapon-spell`, 1 `binding-ritual` (Empowerment, through the
`bindingRitual` helper), 6 `spell`s (2 elite), 2 `signet`s, 3
`item-spell`s (1 elite) and 2 `skill`s (both elite). Board I took the
first twelve; board J takes `spell`, `signet`, `item-spell` and `skill`:
thirteen, the list board A, board H's "(13)" and board I name. Five are
elite (Consume Soul, Reclaim Essence, Attuned Was Songkai, Ritual Lord,
Soul Twisting); elite cinematics are out of scope. All thirteen have
`projectile: undefined`; only Spirit to Flesh and Feast of Souls have an
`area`.

**J is the last Ritualist board.** The ten boards cover the catalog's
111 entries: A 12 and B 11 (Communing, 23); C 12, D 12 and E 10
(Restoration's 32 and the two with no attribute, Draw Spirit `:2645` and
Cautery Signet `:3205`, both on board E); F 11, G 9 and H 9 (Channeling,
29); I 12 and J 13 (Spawning, 25). After this study the Ritualist plan
has no board left to cut; its remaining work is slices.

Row by row:

- **Row 1, Rupture Soul.** The cast: board E's hand cast toward her own
  spirit. The message: a `splash` round the spirit (an effect, not the
  skill's `area`), a `damage` hit and Blind on every foe within 81, then
  `creature-destroyed` (`destroy-target-spirit`, `effects.ts:3022-3028`;
  `destroyCreature`, `:1796-1809`). Board F's shard stands in each foe
  hit, thrown from `spent`: hits and `spent` are one message, so the join
  is honest. Board A's ash blind once on `blind` in each foe's `applied`
  (as board G's Gaze from Beyond), then the renderer's Blind. The spend
  at `spent` with `spentBounds`, `hitBounds` for the foes. With `spent`
  missing (below) the shards stand upright, Explosive Growth's look, and
  the blind on the same hits tells them. No foe within 81: the message
  holds `skill-used` and `creature-destroyed` only, no hit, so the art
  plays nowhere; the wind says the spirit went. Lightning in the sim;
  nothing is electric.
- **Row 2, Spirit to Flesh.** The walk is the renderer's. The touch:
  board E's hand cast, the palm at the spirit. The area is logged at her
  (`origin: "caster"`), so `at` is her feet. The message: a heal on each
  ally within 81 of her, her too (`healed` hits, the caster included),
  then `creature-destroyed`. Board C's climb on each `healed` hit
  (`hitBounds`), the spend at `spent`. **No ring**: the area is real,
  but the climbs say who it reached. Checked: only the touched spirit is
  destroyed, but another allied spirit inside the area is healed, and
  its climb is honest (below). Nobody hurt: no hit; with `spent` missing
  too, nothing but the wind.
- **Row 3, Feast of Souls.** The cast at her (self, `onCaster`). One
  message: `creature-destroyed` for every allied spirit within 81 of
  her, any ally's (`destroy-allied-spirits`, `effects.ts:3076-3088`),
  then a heal, 90 per spirit (`perDestroyedSpirit`, `:651-652`), on
  every party member wherever they stand. One spend at most, at the last
  spirit; the others are their winds. The climb on each `healed` hit,
  with `hitBounds`: no thread, no ring, across the map. Nothing joins a
  heal to a spirit. No spirit near, or nobody hurt: `skill-used` on her
  alone, `playsAtCaster` offers her, and the art draws nothing.
- **Row 4, Reclaim Essence.** The cast at her. One message:
  `creature-destroyed` for each of her own spirits wherever they stand
  (`destroy-own-spirits`, `effects.ts:3090-3098`), then, because one
  died, 17 Energy and every binding ritual recharged. Board F's gather at
  her hand on `energy`, `casterBounds`; one spend at the last spirit,
  `spentBounds` (it can be across the map). Full Energy: no `energy`
  (`effects.ts:784-803`), no gather. The recharges are `recharge-others`,
  which pushes nothing (`effects.ts:3215-3219`): **cut**, the skill bar's.
  No spirit: nothing destroyed, no Energy, nothing drawn.
- **Row 5, Consume Soul.** Board E's hand cast toward the foe. One
  message: `life-stolen` on the foe (a `damage` hit), a heal on her (a
  `healed` hit), and a `splash` `AREA_EARSHOT` round the foe on
  `foe-creatures` (`damage` hits). Board D's take on the foe, board C's
  climb on her, board F's shard in each creature, thrown from the foe.
  `hitBounds`: the creatures can be 350 out. Never a line from the foe
  to her. Full Health: the take alone. No creature near: no shards.
- **Row 6, Doom.** Board E's hand cast; on the `damage` hit, board G's
  hand strike: the release at her hand, board F's shard in the foe.
  Doom shares the plain strike with board G's Channeled Strike and
  Wielder's Strike: no payoff of its own, so the float and the name plate
  tell it. Nothing in the look counts rituals. None recharging: no
  `damage`, no hit, nothing plays, though the cast is spent. **No
  `emptyTarget`.**
- **Row 7, Signet of Creation.** No art on the use, as Signet of Spirits
  (board F). The message's `energy-gain` on her: board F's gather at her
  hand with `casterBounds`. The creatures stand as scenery: no field
  names them. Creatures near and no gather: she was full. No creature:
  no Energy, the signet still used, nothing drawn.
- **Row 8, Signet of Binding.** The use: the chain laid link by link
  from her hand toward the foe spirit's feet. The message: `skill-used`
  on the spirit and her `sacrifice` (`casterPaid`). No hit: `take-control`
  pushes nothing (`effects.ts:3234-3238`). **With `emptyTarget`** the
  spirit is a `targeted` hit (`combat-feedback.ts:443-451`), and the
  chain snaps taut to it, a stake driven at its feet. Board E's price at
  her on `casterPaid` with `casterBounds`. The next snapshot gives the
  spirit her team: the renderer repaints it (checked, below). A failed
  signet sends no `skill-used` and no `sacrifice` (checked, below): no
  chain, no price.
- **Row 9, Energetic Was Lee Sa.** Board D's cast: the ash in, the urn
  condensing, the pip lid shutting last. Held 13 s: the urn, the pip,
  the pip tag, worn on `OnBodyFrame.worn`. The +2 Energy pips are the
  renderer's pips (`energyPips`). The end: the `on: "ends"` trigger's
  own `cause: "skill"` message under the item's id, the holder its
  caster, `energy-gain` on the holder: `energy`, no hit, so it plays only
  with `energyOnly` (`skill-signatures.ts:477`). Board F's gather at the
  holder's hand with `casterBounds`, board D's drop, the tag lit on board
  D's `paid`. Full Energy: no message; the drop on the `onBody` end,
  unlit.
- **Row 10, Attuned Was Songkai and Anguished Was Lingwah.** Board D's
  cast for both. Attuned: the tuning fork, held 45 s; the 41% discount
  is a cost, **cut**; no trigger. Anguished: the crossed stakes, held 50
  s; cheaper and longer hexes are a cost and a duration, **cut**; its
  `on: "ends"` trigger recharges her hexes through `recharge-others`,
  which pushes nothing, so the drop message is empty and dropped
  (`wire.ts:496-498`), **cut**. Either's end is board D's drop, unlit.
- **Row 11, Ritual Lord.** The use: board E's price at her on
  `casterPaid` (the 2% `sacrifice-health`), `casterBounds`; the lead
  condenses at the casting hand, lit for the land. Worn 29 s. Her next
  skill ends it (`#useNextSkillRules`, `simulation.ts:4713-4748`); the
  end comes under Ritual Lord's own id (below), so `spentBy` tells a use
  from a run-out: the lead laid to the ground ahead, lit. Run out: the
  links dropped loose, unlit. The +4 attributes, the 50% faster binding
  ritual and Ritual Lord's own reset recharge: **cut**, the skill bar's.
- **Row 12, Soul Twisting.** The use: the twist condenses round the
  casting hand; no `sacrifice`, so no price. Worn 37 s. Each binding
  ritual cast spends a use (`useOwnSkillModifiers`); nothing counts them.
  The last use ends it as `status-expired` under that ritual's id
  (`#logSpent`), so `spentBy` names the ritual: the twist laid, lit,
  beside the ritual's own bind. Run out at 37 s: the plain end, the four
  links dropped loose, unlit. The 15, the 45% and the 2.6 uses: **cut**.

## Reads apart

Row 14, at 1 px per unit:

- **The spend against the wind and the lid blown.** A spirit that ran
  out, was killed, or was spent with `spent` not found: board A's wind,
  the figure thinning, ash rising, a pile. With `spent` found: the same
  wind over a ring 52 px wide flung level along the ground and a 10 px
  flash at the feet. Board F's Destruction: a lid blown off an urn, ash
  up out of the mouth, shards flying level. Up, out, or off an urn.
- **Six ways shards reach several foes.** Rupture Soul: pointing away
  from the spend, a blind on each. Rupture with `spent` missing:
  upright, the blind on each. Explosive Growth (board I): upright, no
  blind. Clamor of Souls (board H): straight out of a struck foe. A drop
  (board H): round a holder, the urn fallen. Air's Chain Lightning: a
  jagged pale bolt hopping foe to foe. Grey and straight, though the sim
  says lightning.
- **The climbs.** All board C's mend, told by where it is and what stands
  beside it. Spirit to Flesh: round her, by the spend. Feast of Souls:
  anywhere, alone, no thread. Consume Soul: on her while a foe's hem is
  taken. Board C's menders: a thread from a spirit's feet. Board E: a
  spout from her hand. Board I's Boon: under the split shell with its
  lit tag. Flesh's and Feast's climbs are the same mark; where they land
  (beside her and the touched spot, or across the map) and the spend
  tell them, and the name plate where they overlap.
- **The takes.** Consume Soul: board D's take on a foe and the climb on
  her, no line between. Board D's take (Xinrae): round a holder whose
  urn fell. Board E's drain: a take at a spirit, a thread along the
  ground to an ally. Spirit Siphon (board G): a take at a spirit, a line
  through the air to her hand. The take is the same; what is joined to
  it tells them.

Row 15, at 1 px per unit:

- **Doom against board G's strikes.** Doom is the plain hand strike,
  the same as Spirit Burn's, Channeled Strike's and Wielder's Strike's;
  Essence Strike adds the gather, Gaze from Beyond the blind, Spirit Boon
  Strike the climbs. Doom has no payoff of its own: the float and the
  name plate carry it, as board G left its plain three.
- **Signet of Binding's chain against board A's bind and board B's
  lay.** The chain ends at a standing foe spirit's feet with a stake;
  board A's at an empty spot ahead, where a spirit will arrive; board B's
  at an ally's weapon hand. Who stands at the end tells them.
- **Seventeen held urns.** Board J's three, board H's three, board D's
  ten and Vorizun's plain knob. One urn, one hue: the lids are 7 u wide
  and the close read, the tags on the body side the far read, as D and H
  set. The pip and Vorizun's knob are the nearest pair, told by the
  post. At game zoom the seventeen share their look; Energetic's gather
  and the effect bar carry the item.
- **The lord tells against board I's shell, the hex seats and a Monk
  enchantment, on one body.** Iron at the casting hand; nothing on the
  shoulders (board I's ash shell, board H's yoke), nothing on the ground
  (board B's Binding Chains stakes; board H's tap ends in a stake at the
  feet, where the lead's weight hangs free over them), no ring and no
  light from above (the Monk's). Each tell is its own seat.
- **The measurement**, drawn as text in the fourth panel (below).

**Measured at game zoom.** From the kit's own numbers at 1 px per unit,
against the 4 px floor boards A to I found (a 2 to 3 px difference does
not read in game), the script fails the render if a tell drops under
it:

| Tell                                                    | At 1 px/u |
| ------------------------------------------------------- | --------- |
| the spend's ring past the spirit's plate, at its last   | 13.5 px   |
| the spend's flash across                                | 10 px     |
| the spend's ring, front to back                         | 21.84 px  |
| the twist wider than the lead                           | 6 px      |
| the lead's weight off the feet line, worst of 8 facings | 4.4 px    |

So the spend, the lead and the twist measure, and the worst tell is the
lead's 4.4 px over the feet when she faces straight down the screen,
which keeps it apart from board H's tap (a chain that ends in a stake on
the ground). The lead's 5.5 u drop is the longest that holds it. The
lids and their tags are the close read: the three crowns differ from
D's and H's by single strokes about a unit wide, 1 to 2 px apart at game
zoom, so, by board H's rule, the payoff (Energetic's gather) and the
effect bar carry the item.

## The stack

Rows 16 and 17: the card's five stacks.

- **Feast of Souls among two of her spirits and an ally's, members
  hurt, one across the map.** One message: three `creature-destroyed`,
  three heals. Three winds (the renderer's, on the snapshot), one spend
  at `spent` (the last spirit destroyed), and a climb on each healed
  member, the far one by `hitBounds`. Nothing joins a heal to a spirit.
- **Ritual Lord, then a binding ritual.** The price at her and the lead
  worn. Then the binding ritual's own message (board A's bind and the
  spirit's arrival), and Ritual Lord's end under its own id, read
  `spentBy`: the lead laid, lit. The 50% and the reset recharge are the
  skill bar's.
- **Rupture Soul on a spirit beside two foes, then Reclaim Essence with
  no spirit left.** The shards from `spent` and the blinds on both foes,
  the spend, the wind. Then Reclaim: `skill-used` on her alone, no
  `creature-destroyed`, no `energy`: nothing drawn.
- **Holding Energetic Was at full Energy, she casts Anguished Was.** The
  new item ends the old. Energetic's `on: "ends"` gains nothing at full
  Energy, so it sends no message: its urn drops unlit with no gather.
  Anguished's urn condenses in the same seat. Later Anguished's ashes
  run out: the drop, unlit; its recharge sends nothing; nothing else.
- **She takes a foe's spirit with Signet of Binding and casts Signet of
  Creation.** The chain to the spirit and the price at her; the next
  snapshot turns the spirit's colour (the renderer's, no leave and no
  arrival); then the gather at her hand on Creation's `energy`, the
  taken spirit counted by the sim, never by the client.

## Floors

Row 13: the kit (an Energetic urn lit and the lead on one body, a spend
under a wind, a shard thrown from it into a foe, a climb, a spirit) on
the four shipped floors, rimmed ash on the dark two (#5289).

- **Heavenly ground `#e8dfc8`:** the spend's ring reads by its ash-dark
  under-stroke on pale stone, and its flakes by their dark centres. The
  lids, the lead and the stakes are iron, darker than any floor. The core
  flash and the lit tag are spent on pale and read by their glow on the
  iron.
- **Wet sand `#878472`:** the risk, as on every Spirit board. The
  spend's ash ring shares the sand's value; its dark under-stroke and the
  flash at the feet carry it, and the wind over it is the renderer's. The
  iron tells do not depend on the floor.
- **Training ground `#353926`, rimmed:** the spend's flakes and the
  shard's puff take the #5289 rim, and the ring's light stroke turns ash
  pale. The lead and the urn read by their lit iron edges, the lit tag by
  the core.
- **Hall `#3a3834`, rimmed:** the darkest shipped floor. The ring's
  pale-rimmed flakes and its stroke hold it; the shard by its pale core
  edge; the lids by the lit rim of D's base. The renderer's rimmed flag
  (#5289) carries the rest.

## Reduced motion

Row 18: every beat is its last frame. No ring grows, nothing falls or
drifts.

- **The spend:** the ring drawn at its last radius for the frame, no
  growing and no flash; each climb drawn settled, in the frame the
  message arrives. The wind is the renderer's own reduced-motion still.
- **An urn:** board D's still. No ash gathering: the urn in the off hand
  the frame the status lands, the tag lit for its one frame on `paid`,
  the urn on the ground at once on the end.
- **A lord tell:** the lead or the twist at the hand the frame the status
  lands, the price's ash at its end. On `spentBy` the chain laid whole
  and gone; on the plain end the links lying loose and gone.
- **Signet of Binding, Doom, Consume Soul:** the chain laid whole to the
  spirit's feet and the stake driven; board G's release thinned at once
  and the shard standing; the take at its end.

## For the renderer

Checked against `origin/main`: game-core,
`packages/game-session/src/wire.ts`, and in `apps/web/src/render/`
`combat-feedback.ts`, `skill-signatures.ts` and `arena-scene.ts` (hooks
`cast`, `impact`, `onBody`; no `projectile`, which none of the thirteen
has, and no `groundPulse` or `groundAura`, which none needs). The rules:

- Every look keys on a frame field or a snapshot, never on time and
  never on an amount.
- No look pairs two messages by time, or a message with a snapshot
  change. A spender's cast and the winds it causes, an item's drop
  message and its `onBody` end, Ritual Lord's end and the skill that
  spent it are separate.
- "How many" is never computed on the client (below).
- The study adds no wire field. Web-only plumbing that reads wire
  events and snapshot fields is fine.
- No amount drives a look. Rupture's 122 and 10.2 s; Flesh's 198;
  Feast's 90 per spirit; Reclaim's 17; Consume's 57 and 105; Doom's 50
  and 135; Creation's 4 and 10.2; Binding's 80; Energetic's +2 pips and
  8; Attuned's 41%; Anguished's 4.2 and 50%; Ritual Lord's +4, 50% and
  2%; Soul Twisting's 15, 45% and 2.6 uses; and every duration belong to
  the bars, the pips and the floats. `casterPaid` and `healedFor` never
  scale anything.

**On `origin/main` today.** None of the thirteen has a signature:
`signatures/ritualist.ts` holds boards A, B and C (A1 #5511, A2 #5512,
B1 #5555, B2 #5556, C1 #5570, C2 #5571). None of the thirteen ids
appears under `render/` except their five status icons
(`status-icons.ts:268`, `:444`, `:712`, `:735`, `:751`). Every one plays
the generic cast and impact. A spirit a spender destroys leaves on board
A's wind, the same as one that ran out (`spiritChanges` and the wind,
`arena-scene.ts:4587-4600`, the binding branch `:4597-4599`): nothing
says it was spent.

**`spent` is one point, and today it is almost never found.**

- `spentId` takes the **last** `creature-destroyed` in the message
  (`combat-feedback.ts:437-440`), with no hit. Feast and Reclaim can
  destroy several: one spend at most. Never pair a wind with the message
  by time.
- `spentAt` (`arena-scene.ts:5551-5559`) looks in `drawnActors` and
  `risenGone` only. `risenGone` keeps risen-look bodies only (`risenLeft`,
  `dark-risen.ts:493-503`); a binding spirit goes to `spiritGone` and
  `spiritWinds` (`arena-scene.ts:1845`, `:1853-1858`).
- **Checked: a spirit destroyed by the message is already out of
  `drawnActors`.** The sim adds it to `#leaving` (`#creatureFell`,
  `simulation.ts:10735-10741`) and removes it at the end of the same step
  (`#removeLeaving`, `:3708-3712`). The host sends the step's snapshot
  **before** its combat batch (`match-host.ts:1828-1837`); the client
  stores the snapshot at once (`match-client.ts:369-390`) and runs the
  combat handlers on receipt (`:392-401`), and training does the same
  (`local-connection.ts:217-236`). `spentAt` is read on the strike's
  first frame (`arena-scene.ts:5476`), when `drawnActors` already comes
  from the post-step snapshot (`:2846-2848`). So `spent` is `undefined`
  for a spent spirit in practice.
- **Reading `spiritGone` in `spentAt` is therefore required, not
  optional**, for the spend and for Rupture's thrown shards: web-only
  plumbing on snapshot fields, the developer's, on J1's card. It has a
  limit of its own: `spiritGone` lives only until the next snapshot change
  (`arena-scene.ts:4613`), so a message handled a frame late still finds
  nothing. Then the hits carry the skill, Rupture's shards stand upright,
  and the wind alone says the spirit went. That is true, and the study
  accepts it.
- Reclaim's spirits can stand anywhere: the spend needs `spentBounds`
  (`skill-signatures.ts:445`).

**"How many" is never computed on the client.** Signet of Creation's
creature count (`perOwnCreatureWithin`), Doom's recharging rituals
(`per.count` `recharging-skills`), Feast's per-spirit heal and Reclaim's
"if a spirit died" are the sim's. `OnBodyFrame.minion`
(`skill-signatures.ts:587-590`) and the skill bar are **banned** as
inputs. The look keys on the event: `energy` (Creation, Reclaim,
Energetic's drop), a `healed` hit (Flesh, Feast, Consume), `damage`
(Rupture, Consume, Doom), `casterPaid` (Binding, Ritual Lord),
`creature-destroyed` (`spent`). The event can be missing although the
condition held: `gainEnergy` sends nothing to a full caster
(`effects.ts:784-803`) and a heal at full Health sends nothing. Then the
look says nothing, and that is true.

**"Which spirit was taken" is not an event.** `take-control` pushes
nothing ("Nothing lands on anyone", `effects.ts:3234-3238`); the sim
moves the spirit (`#takeControl`, `simulation.ts:2945-2968`). Signet of
Binding's message holds `skill-used` on the spirit and the caster's
`sacrifice` (`lose-health` with no recipient, `effects.ts:2380-2400`):
no hit, not `onCaster`, so it plays nowhere unless the art sets
`emptyTarget` (`skill-signatures.ts:471`), which makes the spirit a
`targeted` hit (`combat-feedback.ts:443-451`; `targeted` on `ImpactHit`
at `skill-signatures.ts:352`). The study keys the chain on
`emptyTarget` + `targeted`: a failed signet sends no `skill-used`
(checked, below), so the chain never draws a take that did not happen.
The new side is the spirit's `team` in the snapshot, the renderer's.

**Six payoffs have no event, and are cut:**

- **Reclaim's binding rituals recharged** and **Anguished's drop
  recharging the hexes**: `recharge-others` pushes nothing
  (`effects.ts:3215-3219`); Anguished's drop message is then empty and
  dropped (`wire.ts:496-498`). The skill bar shows them.
- **Attuned's, Anguished's and Soul Twisting's discounts, and Anguished's
  longer hexes:** costs and durations.
- **Ritual Lord's +4 attributes, its 50% and its own recharge reset;
  Soul Twisting's 45%:** inside the sim, the skill bar's.
- **Energetic's +2 pips:** the renderer's pips (`energyPips`).
- **The taken spirit's side:** the renderer's team colour.
- **Doom with nothing recharging, Rupture Soul with no foe near:** no
  hit. The wind says Rupture's spirit went. A `spentOnly` flag (play at
  `spent` with no hit, as `energyOnly` does at the caster) would be
  web-only and the developer's; the study recommends **not asking**.

**A state is not a payoff.** The three urns are worn for the status's
life (`OnBodyFrame.worn`, `skill-signatures.ts:545`, board D's
precedent); Ritual Lord's lead and Soul Twisting's twist likewise. They
never claim that a discount or a boost happened.

**How the work arrives:**

- **No flight.** All thirteen have `projectile: undefined`.
- **Areas.** Only Spirit to Flesh logs one: `origin: "caster"`, so `at`
  is her position. Feast's `origin: "party"` logs none, and Rupture's and
  Consume's `splash`es are effects, not the skill's `area`
  (`simulation.ts:6314-6324`, the area at `:6317-6323`). Elsewhere `at`
  is the first hit's feet, or the caster for a self cast with no hit
  (`playsAtCaster`, `combat-feedback.ts:223-231`).
- **A self cast** (Feast, Reclaim, Signet of Creation, the three urns,
  Ritual Lord, Soul Twisting) has `skill-used` on the caster, so
  `onCaster` is true (`combat-feedback.ts:508-510`) and it plays at the
  caster with no hit. The art draws nothing extra there when nothing
  happened.
- **A spirit-targeted cast** (Rupture, Flesh, Binding) has `skill-used`
  on the spirit. The spirit is not a hit unless an event lands on it;
  `creature-destroyed` makes none.
- **Hits and counts** (`combat-feedback.ts`): a `heal` makes a hit with
  `healed` +1, **on the caster too** (`:392-395`); a `damage` or
  `life-stolen` a hit with `damage` +1 (`:371-376`); an `energy-gain` on
  the caster sets `energy` (`:420-421`); a `sacrifice` on the caster adds
  to `casterPaid` and is never a hit (`:431-433`). A tick's entry with no
  events is dropped (`wire.ts:496-498`). The damage type is not on the
  wire (`wire.ts:358-365`).
- **An item's drop** is its own `cause: "skill"` message under the
  item's id, logged by `#logFired` with the holder as source
  (`#dropAshes`, `simulation.ts:3899-3916`; `triggers.ts:573-580`,
  `:648`), which the wire turns into `casterId` (`wire.ts:505`).
- **A status spent by a skill** ends as `status-expired` in a message
  under that skill's id (`#logSpent`, `simulation.ts:4686-4705`), read as
  `spentBy` (`skill-signatures.ts:577`, recorded by `SpentEnds.add`,
  `guard-beats.ts:162-172`). Ritual Lord is the exception (below).

**Per skill:**

| Skill                 | What the sim does                                                         | What the look can read                                                             | The look, and the flag                                                                                               |
| --------------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Rupture Soul          | 122 and Blind 10.2 s to every foe within 81 of an allied spirit; kills it | `damage` hits, `blind` in `applied`; `spentId`; no `area`. No foe: no hit          | shards from `spent` (`hitBounds`), the ash blind once, the spend (`spentBounds`, `spiritGone` read). No foe: **cut** |
| Spirit to Flesh       | touch an allied spirit; 198 to allies within 81 of her; kills it          | `area` at her; `healed` hits (her too, other spirits too); `spentId`               | the touch, the spend, climbs (`hitBounds`). No ring                                                                  |
| Feast of Souls        | kills every allied spirit within 81; 90 × that to each party member       | `healed` hits anywhere; the last `spentId`; `onCaster`                             | one spend, climbs (`hitBounds`). The count: **cut**                                                                  |
| Reclaim Essence       | kills all her spirits; if any, 17 Energy and rituals recharged            | `energy`; the last `spentId`; `onCaster`                                           | gather (`casterBounds`), one spend (`spentBounds`). Recharges: **cut**                                               |
| Consume Soul          | 57 stolen from a foe; 105 to foe creatures within 350 of it               | `damage` hit on the foe, `healed` hit on her, `damage` hits on the creatures       | take on the foe, climb on her, shards from the foe in each creature (`hitBounds`)                                    |
| Doom                  | 50 per recharging binding ritual, max 135; none, no damage                | `damage` hit; none, no hit                                                         | board G's hand strike on the hit. The count: **cut**. No `emptyTarget`                                               |
| Signet of Creation    | 4 Energy per own creature within 350, max 10.2                            | `energy`; `onCaster`                                                               | gather (`casterBounds`; a self cast, no `energyOnly`). The count: **cut**                                            |
| Signet of Binding     | 80 `sacrifice`; takes control of a foe's spirit; 50% fail below rank 5    | `casterPaid`; `skill-used` on the spirit; failed: `spell-failed` only              | the chain on `emptyTarget` + `targeted`; price (`casterBounds`). Side: the renderer's team colour                    |
| Energetic Was Lee Sa  | held 13 s, +2 pips; on the end, 8 Energy                                  | worn; the drop message's `energy`, the holder its caster; full: no message         | urn, pip, tag, drop; gather (`energyOnly`, `casterBounds`); the tag lit on `paid`                                    |
| Attuned Was Songkai   | held 45 s; spells and binding rituals 41% cheaper                         | worn; nothing else                                                                 | urn, fork, tag, drop unlit. The discount: **cut**                                                                    |
| Anguished Was Lingwah | held 50 s; hexes cheaper and longer; on the end, hexes recharged          | worn; the drop message is empty and dropped                                        | urn, stakes, tag, drop unlit. The recharge: **cut**                                                                  |
| Ritual Lord           | 2% `sacrifice`; next skill +4, a binding ritual 50% faster, own reset     | `casterPaid`; worn; its end under its own id (`spentBy` = `ritualist.ritual-lord`) | price, the lead, laid on `spentBy`, dropped on the plain end. The boosts: **cut**                                    |
| Soul Twisting         | 37 s; binding rituals 15 cheaper, 45% faster, 2.6 uses                    | worn; `status-expired` under the last ritual's id                                  | the twist, laid on `spentBy`, dropped on the plain end. The discounts: **cut**                                       |

**Known, checked** (the card's list):

- **`spentAt` and a spirit destroyed in the same tick:** not found in
  practice (above). The snapshot that arrives with the message has
  already removed it. Reading `spiritGone` is required; it misses a
  message handled after the next snapshot change.
- **Spirit to Flesh destroys only the touched spirit.**
  `destroy-target-spirit` is in `effectActsOnCaster` ("Once, on the
  primary target", `effects.ts:3980-3986`), so it runs only on
  `targets[0]` (`effects.ts:4198`), the spirit cast on
  (`targeting.ts:150-153`, `:173`). But the area keeps every living ally,
  creatures included (`targeting.ts:155-171`): another allied spirit in
  `AREA_NEARBY` of her is healed, a `healed` hit with a climb of its own,
  which is honest. The existing test covers one spirit
  (`spawning-sacrifice.test.ts:198-222`).
- **A failed Signet of Binding sends no `skill-used`.** `#failsByChance`
  (`simulation.ts:6658-6676`, called at `:6129`) begins the recharge and
  logs a message holding only `spell-failed` on the caster, then returns
  before the release, where `skill-used` is emitted (`:6507-6509`). No
  `sacrifice` either. An `emptyTarget` chain cannot draw a take that did
  not happen, and the price never plays for nothing.
- **Ritual Lord's end does not carry the next skill's id.**
  `#useNextSkillRules` (`simulation.ts:4713-4748`) logs each ended status
  through `#logFired` with `skillId: rule.skillId`, which is
  `ritualist.ritual-lord` (`statuses/ritualist.ts:785`), not through
  `#logSpent`. So `SpentEnds.add` records `spentBy` as Ritual Lord's own
  id. That still tells an end by use from a run-out, which is all the
  look needs; it never names the next skill, and the look never tries.
  Its rule's `which` is `any`: any skill ends it, answered or not.
- **Soul Twisting's last use:** `useOwnSkillModifiers`
  (`status.ts:4726-4741`) returns the status once its uses run out, and
  `#logSpent` (`simulation.ts:4470`) logs `status-expired` under the
  binding ritual's id: `spentBy` is that ritual.
- **Energetic Was's drop** reaches the wire with the holder as
  `casterId` (above) and `energy` set; there are no hits, so it plays
  only with `energyOnly` (`skill-signatures.ts:477`, through
  `playsAtCaster`). At full Energy nothing is sent (`effects.ts:797-799`)
  and the entry is dropped.
- **A spirit whose side Signet of Binding changed** is redrawn in its new
  team colour and is no leave and no arrival: `spiritChanges` keys on id
  only and never compares `team` (`spirit-bindings.ts:400-432`), and
  creatures are painted each frame from `actor.team` (`drawCreature`,
  `arena-scene.ts:6294`, `:6301`).

**The card's line references, corrected.** Most were right. These were
not: Soul Twisting's status runs `statuses/ritualist.ts:970-985`, not
`:986`; `lose-health` is `effects.ts:2380-2400` (the `sacrifice` push at
`:2398`); `take-control`'s comment is `effects.ts:3234-3238`; the wind
loop is `arena-scene.ts:4593-4600` and the `spiritChanges` call through
the wind `:4587-4600`; `spentAt` is `arena-scene.ts:5551-5559`; board A's
arrival-and-wind doc block is `spirit-bindings.ts:46-57`; the
`emptyTarget` check proper is `combat-feedback.ts:445-451`. And two of
the card's expectations were wrong in substance, above: `spentAt` does
not find a same-tick spirit, and Ritual Lord's `spentBy` is its own id,
not the next skill's.

**Needs the developer, on their own card:** the signature hooks for the
thirteen; `casterBounds`, `hitBounds`, `spentBounds`, `energyOnly` and
`emptyTarget` on the arts; reading `spiritGone` in `spentAt` (J1); the
spend, the three lids and tags, the lead, the twist and the chain to a
spirit as web exports; the `worn` reads; any `spentOnly` flag (the study
recommends none); any wire field.

## Decisions

The card's recommendations, taken, with what the checks changed:

- **Nothing new is invented.** Every payoff is an earlier board's shape:
  board A's chain, blind and wind, board C's mend, board D's urn, take
  and drop, board E's hand cast and price, board F's shard and gather,
  board G's hand strike.
- **The spend: one, at `spent`.** Never a spend per wind by timing. It
  needs `spiritGone` read in `spentAt`, so it ships with J1's plumbing;
  without it, it is cut by the data and the hits carry the skill.
- **Rupture's shards point away from `spent`** when it is found, and
  stand upright when it is not. Never a line to the spirit.
- **No ring for Spirit to Flesh.** The climbs say who the area reached.
- **Rupture Soul with no foe, Doom with nothing recharging: nothing
  plays.** No `spentOnly`, no `emptyTarget` for them.
- **Signet of Binding's chain keys on `emptyTarget` + `targeted`.** A
  failed signet sends no `skill-used`, so the chain is never a lie; the
  price plays on `casterPaid`.
- **The three lids by board H's rule**: one urn, one hue, silhouettes on
  D's base under D's clamp, the tags as the far read, close reads at
  game zoom.
- **Two lord tells from board A's iron at the casting hand, never a
  shell.** The lead and the twist measure apart (6 px) and the lead
  stays 4.4 px off the feet at its worst. Their ends key on `spentBy`
  (laid, lit) against the plain end (dropped, unlit). Ritual Lord's
  `spentBy` is its own id, which is enough.
- **The casts:** board E's hand cast for the spells and the lord tells,
  board D's cast for the urns, board A's chain for Signet of Binding, no
  art for Signet of Creation (as Signet of Spirits).
- **The four gathers** (Creation, Reclaim, Energetic's drop, board I's)
  are all board F's `gather` and need no tell apart, board I's rule.
- **The six no-event payoffs are cut**, listed above.

## Open points

- **`spiritGone` and late messages.** `spiritGone` lives until the next
  snapshot change. If the slice finds the spend often missing under
  load, the honest fallback is no spend, never a wind paired by time. A
  web-side record of the last few departed spirits by id, read from the
  snapshot, would be plumbing; the study does not ask for it.
- **Rupture's shards with `spent` found and missing look different**
  (thrown and upright). Both are true to the frame; if the slice prefers
  one look, upright always is the safe one.
- **The twist's ceiling.** Facing straight up the screen, the twist's
  loop would cross r+8 by 1.45 u; it is held 0.5 u under at
  `TWIST_CEIL`, so it slides below the hand there. If that reads as
  detached, the fallback is a smaller `TWIST_R`, never a higher seat; the
  6 px against the lead leaves 2 px to give.
- **Earlier boards' calls at r+8.** Board C's mend core and board F's
  gather ring, called as they are, cross the bar line as board I
  measured; their own slices decide.
- **The lit tag on Energetic's drop** waits for board D's `paid` (D1
  #5603). Until it lands the tag falls unlit, and the gather already says
  the Energy came.

## Slices

The board cuts in three by what the developer touches, as the card
suggested; the checks only add `spiritGone` to J1:

- **J1, the spent spirits** (Rupture Soul, Spirit to Flesh, Feast of
  Souls, Reclaim Essence, Consume Soul: 5). `spiritGone` read in
  `spentAt` (required, above), the spend with `spentBounds`, the shards
  and climbs with `hitBounds`, Rupture's ash blind, Reclaim's gather with
  `casterBounds`, Consume's take. Comes after F1 (#5635, `gather`, the
  shard) and D1 (#5603, `take`). Lane: the Ritualist signature table
  (`signatures/ritualist.ts`).
- **J2, the signets and the lords** (Signet of Creation, Signet of
  Binding, Doom, Ritual Lord, Soul Twisting: 5). The gather, the chain to
  a foe's spirit on `emptyTarget` + `targeted`, the price on `casterPaid`
  with `casterBounds`, Doom's hand strike, the lead and the twist on
  `worn` and their ends on `spentBy`. Comes after E1 (#5618, `price`), G1
  (#5646, the hand strike) and J1 (the same file).
- **J3, the ashes** (Energetic, Attuned and Anguished Was: 3). Three lids
  and tags on the held urn, the cast, the drop, Energetic's gather with
  `energyOnly` and `casterBounds`, the lit tag on `paid`. Comes after D1
  (#5603), H2 (#5661) and J2 (the same file).

## Out of scope

The earlier boards, whose kits this board imports as they are: A
(#5478, PR #5509), B (#5514, PR #5543), C (#5559, PR #5565), D (#5575,
PR #5580), E (#5598, PR #5611), F (#5620, PR #5625), G (#5633,
PR #5639), H (#5644, PR #5653) and I (#5662, PR #5665). **No Ritualist
board follows**: J closes the plan's ten.

Elite cinematics, mechanics, sound and intent are out of scope, and so
is game code. The developer's, on their own cards: the signature hooks;
`casterBounds`, `hitBounds`, `spentBounds`, `energyOnly` and
`emptyTarget` on the arts; reading `spiritGone` in `spentAt`; the `worn`
reads; any `spentOnly` flag; any wire field.
