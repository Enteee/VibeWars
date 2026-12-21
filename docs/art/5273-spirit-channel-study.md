# Channeling, the spirits and the weapon spells: signature study (Ritualist slice, board F)

The sixth Ritualist slice of the signature visuals epic (#5273), board
F of the ten the Ritualist plan cuts, and the first in Channeling Magic:
the four binding rituals that hurt foes (Gaze of Fury, Bloodsong,
Destruction, Agony), the attribute's one signet (Signet of Spirits) and
its six weapon spells (Weapon of Aggression, Splinter Weapon,
Warmonger's Weapon, Wailing Weapon, Nightmare Weapon, Weapon of Fury).
Boards C to E made the dead thing mend. Board F makes it bite, and so it
**sets Channeling's hurt**: board A's shard. It is board A's shot in the
air and one splinter of ash standing in the foe at the land, and it
lands only where the message names a foe.

Board F on one sheet: `scripts/assets/5273-spirit-channel-study.mjs`
draws `5273-spirit-channel-study.png` (1076 by 6678, 2.58 MiB) with the
kit in `scripts/assets/spirit-channel-vocab.mjs`. That kit imports board
E's `spirit-heal-vocab.mjs`, and through it boards D, C, B and A, as
each board imports the last. It adds on top: `CHANNELERS`, `RIDERS`,
`chanMark`, `chanStance`, `chanSpirit`, `chanArrive`, `chanDepart`,
`shardIn`, `flight`, `drink`, `pinch`, `lidBlown`, `turn`, `gather`,
`riderTag`, `riderCuff`, `riderBand`, `wornRider`, `settleRider`,
`shedRider`, `wristWrap`, `splinter` and `cut`. To read apart from, it
also adds `airBolt`, `mesmerCut`, `steelPin` and `rangerSplinter`. No
earlier kit changes and nothing recolours a board A to E look.

The sheet's rows:

- row 0, the family;
- rows 1 to 11, the eleven skills at 1.4 px per unit, four beats each
  (the cast; the land or the arrival; the work or the payoff; the end,
  or not);
- row 12, the floors;
- rows 13 and 14, reads apart;
- row 15, the stack;
- row 16, the reduced-motion stills.

Numbers are the catalog's at rank 12
(`packages/game-core/src/skills/catalog/ritualist.ts`,
`statuses/ritualist.ts`), checked on `origin/main`.

![Spirit channel study](5273-spirit-channel-study.png)

## Family language

Each board adds one idea:

- **Board A:** Spirit is binding, a dead thing pinned to the ground by
  iron.
- **Board B:** its power is laid on a living body by a chain to the hand.
- **Board C:** the dead thing mends, and the mend climbs.
- **Board D:** the ashes are carried and spent.
- **Board E:** the Ritualist's own heal is board C's mend, sent from the
  hand.
- **Board F:** **Channeling's hurt is board A's shard, and it lands only
  where the message names a foe.** Restoration's mend runs along the
  ground and climbs an ally. Channeling's shard goes out flat and lands
  on a foe.

**The shard** (`shardIn`, `flight`). In the air it is board A's shot
unchanged: the ash dart with the core head. At the land, one splinter of
ash 9 u long stands in the foe's near rim, 2 u under the body centre. It
has a dark under-stroke, the core on its leading 5 u, and a puff of ash
off it. It is board A's `secondShard` once, at the middle. Straight,
single and grey: never a jagged line. Every hurt on the board is this
shard, or two of them:

- a spirit's shot (Fury, Bloodsong);
- the shards out of a blown urn (Destruction);
- a pinch at each foe an aura hurt (Agony);
- a blade's rider (Splinter; Warmonger's, Wailing and Nightmare have
  their own payoffs, below).

**The four channelers** (`chanSpirit`, `CHANNELERS`). They stand on
boards A and C's stances. Fury and Bloodsong are shooters on one stake.
Destruction stands on board C's lidded urn, Life's stance, because both
are bursts that wait. Agony is an aura on three stakes. Their marks use
board A's grammar, an iron glyph in a 6 by 6 u box on the 4.2 u ash
disc, lit to the core on the beat the payoff happened:

- **the crossed shards** (Fury): Pain's shard twice, crossed;
- **the cup** (Bloodsong): a filled bowl on a stem;
- **the star** (Destruction): six rays round a full dot;
- **the pinch** (Agony): two chevrons closing on a point.

**The payoffs, one helper each, lit only when the message names them:**

- **The drink** (`drink`, Bloodsong's `life-stolen`): the shard, and
  three flakes pulled out of the foe back toward the shot.
- **The pinch** (`pinch`, Agony's `healthLost`): two shards close on the
  foe's chest from both sides and meet in a core point. There is no
  flight, because a holder does not throw.
- **The lid blown** (`lidBlown`, Destruction's departure and burst):
  board C's lid thrown off, a puff from the mouth, the shards flying
  level to each foe hit.
- **The turn** (`turn`, Gaze of Fury's `spent`): the old spirit thins on
  its spot and its mark is knocked off, thrown and falling to the feet,
  while Fury condenses in its place.
- **The gather** (`gather`, Signet of Spirits' `energy`): ash drawn in
  from a full ring round the caster to the reaching hand, and a core
  point forming there.

**The six weapon spells** (`wornRider`, `RIDERS`). Each takes board B's
lay, settle and shed, its two-link cuff, and one shared plain band of
ash along the blade. The tag names the skill. Tags use board B's
grammar, a 5 u glyph on the 3.6 u ash disc:

- **the spur** (Aggression): two chevrons forward;
- **the fan** (Splinter): three shards out of one point;
- **the stop** (Warmonger's): a ring struck through;
- **the cry** (Wailing): an open mouth and its sound;
- **the crescent** (Nightmare): a moon with its bite;
- **the rising bars** (Fury): three bars, short to tall.

Two of them change board B's beats:

- **Aggression's lay** (`wristWrap`) wraps three links round the
  caster's own wrist at once.
- **The cut** (`cut`, Warmonger's and Wailing): one iron link shuts on
  a foe's hand with a core flash. On Warmonger's it is the casting
  hand, the cast's ash dropping off it. On Wailing it is the weapon
  hand, the swing caught at its wind.

**Scale.** Bodies are 14 u, the shard 9 u by 1.9 u, the pinch's shards
7 u each closing to a 4 u gap. The marks are 6 by 6 u on the 4.2 u disc
and the tags 5 u on the 3.6 u disc. The gather's ring is 34 by 20 u.
Aggression's coil reaches 10.55 u from its centre.

**Colour.** The `SPIRIT` palette as shipped:

- ash `#8a9088`: the shards, the flakes, the band;
- ash dark `#4c524d`: the shard's under-stroke;
- ash pale `#c9cfc4`: the pinch's edge and the dark-floor rims;
- iron `#222a24`: the marks, the tags, the cuffs, the lid;
- green `#76c96f` and core `#eaffe4`, the renderer's: the shard's edge,
  the lit marks and tags, the cut's flash, the gather's point.

There is no new hue. Violet (the Necromancer, Air), pink (the Mesmer)
and wood (the Ranger, Steel) are drawn only to read apart from.

## The eleven

Numbers at rank 12.

| Row | Skill                     | Type, target                  | Cost, cast, recharge | The work                                                            | The payoff lit, or not                                                         |
| --- | ------------------------- | ----------------------------- | -------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| 1   | Gaze of Fury              | binding ritual, allied spirit | 10, 2 s, 20 s        | the old spirit destroyed; Fury (level 8, 17 a blow, 54 s)           | the turn on `spent`; Fury's shard on its own weapon message                    |
| 2   | Bloodsong                 | binding ritual, self          | 5, 1.5 s, 30 s       | a level 6.6 shooter, 126 s; its blow deals 0 and steals 21          | the drink on `life-stolen`; board C's steal back only on a heal on it          |
| 3   | Destruction               | binding ritual, self          | 10, 3 s, 20 s        | a level 8.2 spirit, 30 s; on leaving, 8 a second lived, ≤150        | the lid blown on the departure; a shard in each foe the burst hit              |
| 4   | Agony                     | binding ritual, self          | 10, 3 s, 30 s        | a level 6.6 aura, 78 s; 8.6 a second to each foe in earshot         | the pinch on `healthLost`; the quiet crumble and lit mark on each payment      |
| 5   | Signet of Spirits (elite) | signet, self                  | 0, 1 s, 20 s         | +10.2 Energy if any spirit is in earshot                            | the gather on `energy`; no spirit near or full Energy, nothing                 |
| 6   | Weapon of Aggression      | weapon spell, **self**        | 10, ¼ s, 10 s        | attack 25% faster, 13 s                                             | worn look only                                                                 |
| 7   | Splinter Weapon           | weapon spell, ally            | 5, 1 s, 8 s          | 20 s; next 4 hits: 33 to up to 4 foes adjacent, struck foe excluded | a shard from the bearer's side in each splashed foe; nothing at the struck foe |
| 8   | Warmonger's Weapon        | weapon spell, ally            | 10, 1 s, 30 s        | 11 s; a hit on a foe not attacking interrupts                       | the cast cut on `interrupted`; a miss draws nothing                            |
| 9   | Wailing Weapon            | weapon spell, ally            | 5, 1 s, 15 s         | 11.8 s; a hit on an attacking foe interrupts                        | the swing cut on `interrupted`; no message, nothing                            |
| 10  | Nightmare Weapon          | weapon spell, ally            | 5, 1 s, 10 s         | 12 s; next 3 hits deal 42 less and steal 42                         | board C's steal back to the bearer on its `heal`; at full Health, no run       |
| 11  | Weapon of Fury (elite)    | weapon spell, ally            | 5, 1 s, 8 s          | 17 s; +100% adrenaline, +1 Energy a hit                             | worn look only; the per-hit tell is cut                                        |

Catalog lines:

- the four binding rituals: Gaze of Fury `catalog/ritualist.ts:973`
  (effects `:1000-1015`), Bloodsong `:2006`, Destruction `:2125` (its
  `burstingSpirit` at `:2137-2145`), Agony `:3149`;
- the signet: Signet of Spirits `:1376`, its `caster-spirit-within`
  condition at `:1405-1416`;
- the weapon spells: Aggression `:241`, Splinter `:338`, Warmonger's
  `:2378`, Wailing `:2413`, Nightmare `:2448`, Fury `:2478`.

Status lines (`statuses/ritualist.ts`): `weapon-of-aggression` `:165`,
`splinter-weapon` `:207`, `warmongers-weapon` `:642`, `wailing-weapon`
`:662`, `nightmare-weapon` `:677`, `weapon-of-fury` `:692`, `agony`
`:838`.

Row by row:

- **Gaze of Fury** (row 1). The cast is aimed at an allied spirit and
  `CastFrame.facing` is turned to the target, so it takes board B's lay
  along the facing, the chain laid to the spirit's chest. It is not
  board A's bind at the feet. The cast message's `creature-destroyed`
  gives `spentId`, so `ImpactFrame.spent` is where the old spirit stood,
  and the turn plays there.
  - The knocked mark is the tell that says swap, not an expiry plus a
    summon.
  - The old spirit sends no `death`, so board A's snapped links never
    play.
  - Fury arrives by board A's `spiritChanges` on one stake with the
    crossed shards.
  - Its shots are its own `cause: "weapon"` messages from a body whose
    `skillId` is `ritualist.gaze-of-fury`. The shard lands and the mark
    lights, told from Pain and Anguish by the mark alone.
- **Bloodsong** (row 2). The cast is board A's bind; its `skill-used`
  targets the caster. It arrives on the one-stake stance with the cup.
  - Its blow carries `life-stolen` on the foe and no `damage`: a steal
    emits only `life-stolen` (`effects.ts:722-760`). So `spiritShotOf`
    lands nothing today. The land is the drink, keyed on `life-stolen`,
    and the cup lights.
  - Board C's steal back, foe to spirit, plays only when the same
    message has a `heal` on the spirit (`gainHealth`, `effects.ts:754`).
    A spirit at full Health steals with no run back, and that is true.
- **Destruction** (row 3). The cast is board A's bind. Alive, it is
  board C's lidded urn, shut, with the star. It does nothing alive, so
  nothing leaks.
  - When it leaves (killed, destroyed or expired), the departure blows
    the lid off. That is a snapshot read, every time.
  - The burst is its own message: `sourceId` the owner, `damage` on each
    foe, no `skill-used`, no area. The shards fly level from the mouth
    to each foe it hit.
  - The origin needs `urnOf`'s owner-and-skill join. When the join is
    not unique, because an owner can hold two Destructions, the flight
    is cut and each shard stands alone at its foe.
- **Agony** (row 4). The cast is board A's bind. It arrives on three
  stakes with the pinch.
  - Each pulse is its own message under `ritualist.agony` whose source
    is the spirit, a `health-loss` hit on the foe (`healthLost` 1). The
    pinch plays at each foe hit.
  - Each payment is `health-lost` with `statusId: "agony"` on the
    spirit: board C's quiet crumble, one flake a payment, and the pinch
    lit.
  - The cast and the pulses share the skill id. The cast has
    `onCaster` and no hits, so the art draws nothing for it.
- **Signet of Spirits** (row 5). There is no art on the cast. The gather
  plays at the caster (`casterBounds`) when the cast message carries
  `energy`, which is exactly when a spirit of any team stood in earshot
  and the caster was short of Energy.
  - Which spirit counted is not on the wire, so no spirit is lit.
  - No spirit near, or a caster at full Energy: no `energy-gain`.
    `playsAtCaster` still offers the caster, and the art draws nothing.
- **Weapon of Aggression** (row 6). The profession's only self-cast
  weapon spell, so there is no bearer to lay a chain to. Keyed on the
  catalog's `target: "self"`, three links coil round the caster's own
  weapon wrist at once (a ¼ s cast has no time to lay). The wrap flashes
  on the land. Worn: the cuff, the band, the spur. The 25% is
  `attackDurationMultiplier`, with no event and no rider, so nothing
  plays while it is worn. It ends with `status-expired` and board B's
  unlit shed.
- **Splinter Weapon** (row 7). Lay, settle, the fan. The rider is a
  `cause: "skill"` message under the spell's id whose source is the
  bearer (`weapon-attack.ts:1048`), with `damage` on each foe adjacent
  to the one struck. A shard flies level from the bearer's side
  (`casterFeet`) to each and stands in it.
  - The struck foe is not in the message: no thread from it, cut.
  - No adjacent foe: no message, nothing.
  - The fourth hit ends it (`endsAfterHits`): unlit shed.
- **Warmonger's Weapon** (row 8). Lay, settle, the stop. On a casting
  foe the rider's `interrupt` lands as `interrupted` on its hit, and the
  cast cut plays on the foe's casting hand. The stop lights.
  - An idle foe gets `interrupt-missed` (`effects.ts:2809-2813`), which
    is no hit, so nothing plays.
  - An attacking foe: no events, no message.
- **Wailing Weapon** (row 9). Lay, settle, the cry. On an attacking foe,
  `attack-interrupted` (`effects.ts:1341`) sets `interrupted`, and the
  swing cut plays on the foe's weapon hand with the blade at its wind.
  The cry lights.
  - A foe not attacking: no events, no message.
  - Warmonger's and Wailing read apart by tag and by which hand.
- **Nightmare Weapon** (row 10). Lay, settle, the crescent. The rider
  carries `life-stolen` on the foe and a `heal` on the bearer, who is
  the message's caster. Board C's steal back runs from the foe to the
  bearer with `casterBounds`, and the mend climbs.
  - Both links of the cuff stay shut. Board C's Vengeful has one link,
    and it springs.
  - A bearer at full Health steals with no run back.
  - The third hit ends it: unlit shed.
- **Weapon of Fury** (row 11). Lay, settle, the rising bars, unlit on
  every swing. The trigger's message comes from the Ritualist (the
  status's source, `triggers.ts:664-671`) with an `energy-gain` on the
  bearer. That makes no hit unless the Ritualist is its own bearer.
  Adrenaline never reaches the client. Worn look only. No gold on the
  elite.

## Reads apart

Row 13 is at game zoom (1 px per unit), row 14 at study scale except
where noted:

- **The four marks against board A's twelve and board C's five.** The
  crossed shards are the one diagonal mark among upright ones: Pain is
  one upright shard, Anguish two upright. The cup is the one filled
  bowl. The star's six rays are apart from the lull's arc and the
  urn's body. The pinch's two chevrons are apart from the pulse's line
  and the ladder's rails. Each is a 6 u glyph, the size board A
  measured.
- **The six tags against board B's six and board C's seven.** The
  spur's two chevrons against Guided's one point. The fan against the
  cleft. The stop, a struck ring, against the full ring and the
  lantern. The cry, the crescent and the rising bars have no near
  shape. Lit beside unlit: the core swap carries the payoff.
- **The six worn on one band.** The tags tell them apart, at 4.4 px
  across. A per-skill band shape of 2 to 3 px does not read at 1 px
  per unit (boards A to E's lesson), so all six share board B's plain
  band.
- **Board F's weapon spells against boards B and C.** Board B's band
  runs along the blade in its own shape. Board C's bar lies across the
  blade at the hand. Board F's band is board B's, plain, with its own
  tag.
- **Destruction against Life and Restoration.** Destruction's lid is
  thrown and the shards fly level into foes. Life's lid lifts and ash
  goes up and rains on allies. Restoration's urn tips and pours along
  the ground to the dead. Three silhouettes: lid thrown, lid lifted,
  urn tipped.
- **Nothing electric.** The shard is straight, single and grey. Air's
  bolt (`5273-air-strikes-study.md`) is a pale violet-white jagged line.
- **Agony's prick against board A's crumble and board C's quiet
  crumble.** The prick is on the foe. Both crumbles are on the spirit.
  Agony's own payment is the quiet crumble, so they are told apart by
  which body they are on, never by size.
- **Splinter against Sundering and the Ranger's Splinter Shot** (at game
  zoom). Sundering lights the cleft at the victim's rim, one body.
  Splinter stands a grey shard in each foe beside the struck one, from
  the bearer's side, and nothing at the struck foe. Splinter Shot bursts
  wood at the struck foe's guard and stands brown slivers in the others
  (`5273-steel-volleys-study.md`).
- **The cuts against board A's broken chord, a Mesmer interrupt and a
  Steel interrupt.** The cut is one grey link and a core flash on one
  hand. The chord spans both hands and snaps in the middle. The
  Mesmer's snap is two pink hairlines at the hand
  (`5273-arcane-interrupts-study.md`). The Steel interrupt is a shaft
  through the hand with a six-point spark
  (`5273-steel-interrupts-study.md`).
- **Nightmare against board C's steal back and the Necromancer's
  steal.** Nightmare's is board C's grey run on the ground, played on a
  bearer striking. Board C's played on a bearer struck. The
  Necromancer's steal is violet smoke through the air.
- **Fury's arrival by turn against a plain arrival and board E's Draw
  Spirit.** A plain arrival condenses from above with nothing at the
  spot before. Draw Spirit stands a spirit up out of the ground at a
  new spot. The turn happens where a spirit already stood, and that
  spirit's mark is knocked off as Fury condenses.
- **The gather against board A's arrival, board E's Soothing lid and an
  Ether sash.** The gather has no figure, no urn and no cloth. Its ring
  is whole and closes on the hand after the cast. Board E's hand cast
  rises from below in a half ring before the land.

**The r+8 line.** The script measures every mark it draws over a body
against the bar line over the eight facings, and fails the render on a
crossing. Margins, in units under r+8:

| Mark               | Worst margin (u) | How                                                                                                                                                            |
| ------------------ | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| tag                | 0.5              | held: the tag's disc never rises over `TAG_CEIL`, 18.44 u over the centre; unheld it would be 2.45 u over at 225°, which is board B's `underLine` case in game |
| Aggression's coil  | 0.5              | its centre slides down the forearm to `WRAP_CEIL`, 10.95 u over the centre                                                                                     |
| the gather's point | 0.8              | board E's clamped `castHand`                                                                                                                                   |
| the cast cut       | 2.41             |                                                                                                                                                                |
| the swing cut      | 2.81             |                                                                                                                                                                |
| the shard          | 7.35             | its tail, thrown from straight above                                                                                                                           |
| the pinch          | 13.3             |                                                                                                                                                                |

## The stack

Row 15:

- **One foe in the same second** under Agony's pulse, struck by
  Bloodsong and caught in Destruction's burst. These are three
  messages, so three looks: the pinch meets at the chest and the two
  shards stand in the rim from their own sides. No look reads another's
  amount, and the floats stack as the renderer's.
- **Gaze of Fury on the caster's own Destruction.** Destroyed, it
  leaves, so it bursts: the lid thrown, the shards in the foes. Fury
  condenses on the same spot. The burst message, the departure and the
  arrival land in one frame. The thrown lid carries the swap here, and
  whether the knocked mark also plays is the F1 developer's call.
- **A weapon spell replacing another.** Only one is worn at a time
  (`EXCLUSIVE_CATEGORIES` has `weapon-spell`, `status.ts:97-104`).
  Warmonger's cuff springs open unlit and its stop drops, while
  Nightmare's cuff shuts lit on the same hand. The band is shared, so
  only the cuffs and the tags move.
- **Nightmare's steal on a bearer under a board C mend.**
  Recuperation's thread comes from its feet and Nightmare's steal back
  comes from the foe, two grey runs on the ground from two sides. Board
  C's mend is drawn once.

## Floors

Row 12 puts the kit on the palest and the darkest shipped floors, with
rimmed ash on the dark two (#5289):

- **Heavenly** (`#e8dfc8`): the ash is darker than the floor, so the
  shards and the pinch read as grey strokes and the blown lid is the
  strongest mark.
- **Wet sand** (`#878472`): the risk, as on every Spirit board. The ash
  shares the sand's value, so the shard is carried by its dark
  under-stroke and its core edge. Iron on ash, the cuffs and the tags,
  is a 40% step and holds.
- **Training Ground** (`#353926`): the shard's under-stroke is lost, and
  its ash body and core edge carry it. The lid's lit rim draws the
  iron.
- **The hall** (`#3a3834`): rimmed ash on near-black. Nothing on the
  board depends on a dark mark on a dark floor.

## Reduced motion

Row 16: every beat is its last frame. Nothing flies, falls or tumbles.

- **The shooters:** the shard standing and the mark lit, no flight.
  Bloodsong's steal back is laid whole.
- **Destruction:** the lid lying off and a shard in each foe.
- **Gaze:** Fury standing and the old mark at its feet.
- **Agony:** the pinch drawn shut and the mark lit.
- **The signet:** the core point in the hand.
- **The weapon spells:** the lay drawn whole, the cuff shut and the tag
  lit on the payoff frame, the cut's link shut, the shed drawn open.
  Aggression's wrap is drawn coiled.

## For the renderer

Checked against `origin/main`: game-core,
`packages/game-session/src/wire.ts`, and in `apps/web/src/render/`
`combat-feedback.ts`, `skill-signatures.ts`, `spirit-bindings.ts`,
`spirit-weapons.ts` and `arena-scene.ts` (hooks `cast`, `projectile`,
`impact`, `onBody`). The rules:

- Every look keys on a frame field or a snapshot, never on time and
  never on an amount.
- No look pairs two messages by time. A swing and its rider's message
  are two messages.
- The study adds no wire field.
- `damage`, `healedFor`, `healthLost` and a payment's `amount` never
  scale anything. Board A's amount-keyed `flakesFor`
  (`spirit-bindings.ts:165-167`) is not used for Agony.

**On `origin/main` today.** No board F skill has a signature:
`signatures/ritualist.ts:23-28` holds board B1's six. The four spirits
arrive and leave on board A's wind with no stance and no mark:
`SPIRIT_KINDS` (`spirit-vocab.ts:60-73`) lists board A's twelve, and
`spiritKind` (`:78-82`) returns nothing for them.

**How the work arrives:**

- **A spirit's kind** is the `WireCreature.skillId`
  (`packages/game-protocol/src/p2p.ts:747`, set at `wire.ts:765`): the
  skill that summoned it. Fury's is `ritualist.gaze-of-fury`.
- **A shooter's shot** is its own `cause: "weapon"` message, read by
  `spiritShotOf` (`spirit-bindings.ts:481-530`) only for
  `SPIRIT_SHOOTERS` (`:429-436`), with the payoff per kind in `PAYOFF`
  (`:468`). It counts only `damage` events (`:498`, `:507-509`).
- **A weapon spell's rider** (`onAttackHit`) is a `cause: "skill"`
  message whose source is the bearer (`weapon-attack.ts:1048`), sent
  only when it has events. **A `bearer-hits` trigger's** message has the
  status's source, the Ritualist, as its source (`triggers.ts:576`,
  `:664-671`).
- **Hit fields** (`combat-feedback.ts`):
  - `life-stolen` counts as `damage` (`:361`);
  - `health-loss` is a hit with `healthLost` +1 (`:367-372`);
  - `interrupted` and `attack-interrupted` both set `interrupted`
    (`:405-407`);
  - `energy-gain` sets `energy` on the caster (`:410-411`), and on
    anyone else it makes no hit of its own (`:415-417`, `:472-477`);
  - `creature-destroyed` sets `spentId` and makes no hit (`:427-429`);
  - with `emptyTarget` (`:434-441`) the `skill-used` target is a hit
    with every count 0;
  - `onCaster` is at `:498-500` and `playsAtCaster` at `:214`.
- **What never arrives:** `adrenaline-gained` (`wire.ts:481-483`), and a
  tick's entry with no events (`wire.ts:496`).

**Beat by beat, with who builds it:**

| Beat                    | Reads                                                                                                                                                                                                                                                                                                                                                                                                          | Status                                                                                                                                                                                      |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Gaze's cast             | `cast` hook, board B's lay along `CastFrame.facing` (`skill-signatures.ts:119-123`)                                                                                                                                                                                                                                                                                                                            | the developer's                                                                                                                                                                             |
| Gaze's turn             | `ImpactFrame.spent` (`skill-signatures.ts:394`) from the cast's `creature-destroyed` (`destroyCreature`, `effects.ts:1796-1809`, own team only). The art needs `emptyTarget`, or must play on `spent` with no hits.                                                                                                                                                                                            | `spentAt` (`arena-scene.ts:5286-5294`) looks only in drawn actors and `risenGone`, so it misses a spirit already gone: a spirit-gone lookup, web-only, the developer's                      |
| Fury standing, its shot | `spiritChanges` (`spirit-bindings.ts:394`); `SPIRIT_KINDS` entry (shot), `SPIRIT_SHOOTERS` entry, `PAYOFF` a plain `damage` land as Pain's, the crossed shards                                                                                                                                                                                                                                                 | the developer's                                                                                                                                                                             |
| Bloodsong's shot        | `life-stolen` on the foe; `PAYOFF` for `life-stolen` plus the `SPIRIT_SHOOTERS` and `SPIRIT_KINDS` entries; board C's steal back on the spirit's `heal`                                                                                                                                                                                                                                                        | the developer's; check whether a 0-damage blow logs a `damage` 0 (`effects.ts:463-465`)                                                                                                     |
| Destruction's lid       | the departure, a snapshot read (`spiritChanges`)                                                                                                                                                                                                                                                                                                                                                               | the developer's                                                                                                                                                                             |
| Destruction's shards    | the burst message (`#burstLeaving`, `simulation.ts:3634-3704`): owner as source, `damage` on each foe, no `skill-used`. Its own match beside `restorationBurstOf` (`spirit-bindings.ts:538`), not `impact`. The flight from `urnOf`'s owner-and-skill join (`:553-563`); land only when the join is not unique. No message when no foe is in range or the spirit lived under 1 s (`:3657-3659`, `wire.ts:496`) | the developer's; the radius ring is **cut** (not on the wire)                                                                                                                               |
| Agony's prick           | each pulse message, source the spirit (`simulation.ts:3540`, `:3334-3365`): `healthLost` on the foe                                                                                                                                                                                                                                                                                                            | the developer's; check that `ImpactFrame` resolves a creature source: `arena-scene.ts:5210-5226` finds it in `drawnActors`, which holds creatures, but has no fallback when it is not drawn |
| Agony's payment         | `health-lost` with `statusId: "agony"` (`#landCharge`, `simulation.ts:7103-7130`): `agony` in `SPIRIT_PAYMENTS` (`combat-feedback.ts:265`), board C's quiet crumble                                                                                                                                                                                                                                            | the developer's                                                                                                                                                                             |
| Agony's foes' worn mark | needs the aura walk: `ownStatusesOf` (`skill-signatures.ts:786-815`) never walks `creature.aura`                                                                                                                                                                                                                                                                                                               | **cut**, the developer's later, as boards A and C                                                                                                                                           |
| Signet's gather         | `energy` on the caster, `casterBounds` (`skill-signatures.ts:443`)                                                                                                                                                                                                                                                                                                                                             | the developer's; which spirit counted is **cut**                                                                                                                                            |
| Aggression's wrap       | the `cast` hook keyed on the catalog's `target: "self"`                                                                                                                                                                                                                                                                                                                                                        | the developer's; a speed tell is **cut**                                                                                                                                                    |
| The settle and the shed | board B's, through `weaponSpell` (`spirit-weapons.ts:370`) with six new kinds and tags                                                                                                                                                                                                                                                                                                                         | the developer's                                                                                                                                                                             |
| Splinter's shards       | the rider's `damage` hits, from `casterFeet`; `hitBounds` (`skill-signatures.ts:464`) for a splash past `bounds`                                                                                                                                                                                                                                                                                               | the developer's; the struck foe is **cut**                                                                                                                                                  |
| The cuts                | `interrupted` on the foe's hit                                                                                                                                                                                                                                                                                                                                                                                 | the developer's                                                                                                                                                                             |
| Nightmare's steal back  | the rider's `life-stolen` and the bearer's `heal`, `casterBounds`                                                                                                                                                                                                                                                                                                                                              | the developer's                                                                                                                                                                             |
| Fury's per-hit Energy   | a web-only `energyGainHits` flag                                                                                                                                                                                                                                                                                                                                                                               | **cut**                                                                                                                                                                                     |

**Known to check, on the developer's card:**

- that a weapon spell rider's `damage` (Splinter) does not also trigger
  a generic impact mark under the signature;
- that board C's `lidUrn` and `quietCrumble` and the `SPIRIT_KINDS`
  extension land with #5570 before the spirit panels lean on them.

## Decisions

The card's recommendations, taken as the architect signed off:

- **Signet of Spirits stays on this board.** It is the plan's eleventh
  by elimination, and its one read (Energy from a spirit near) belongs
  with the spirits.
- **The six share board B's plain band, and the tag carries the skill.**
  A per-skill band shape does not measure apart at game zoom (row 13).
- **Splinter's struck foe is cut.** Shards land at each splashed foe
  from the bearer's side, and nothing joins them to the swing.
- **Destruction's burst does not name its spirit.** The burst message
  carries the owner and the skill, not the creature. The origin is
  `urnOf`'s owner-and-skill join when it is unique. Otherwise the
  shards land with no flight. The lid blows on the departure every
  time, because that is a snapshot read of the spirit itself.
- **Weapon of Fury's per-hit Energy is cut.** Worn look only.
- **Gaze's turn is a beat on `spent`, and its cast is a lay along the
  facing.**
- **Weapon of Aggression's lay wraps the caster's own wrist.**
- **Agony's foes' worn mark is cut** until the aura walk lands.

Where the study departs from the card:

- **Fury's shot is a plain `damage` land.** It adds nothing beyond the
  lit mark, so Fury reads as a shooter.
- **The tags are held under r+8 in the study.** They clamp as board B's
  `underLine` does in game. Unheld, a tag would cross by 2.45 u when
  the bearer faces up-left, so the clamp is required, not cosmetic.
- **Aggression's coil also slides down the forearm** under the same
  rule.

## Open points

- **The marks and the tags at game zoom** are at board A's and board
  B's sizes (6 u and 5 u). Whether the crossed shards read apart from
  Pain's single shard in motion, rather than on a still, is the F1
  developer's to confirm in the browser.
- **Bloodsong's 0-damage blow.** If it logs a `damage` 0 as well as the
  `life-stolen` (`effects.ts:463-465` logs a hit cut to 0), today's
  `spiritShotOf` would land board A's plain shot for it. The `PAYOFF`
  entry must then prefer the drink.
- **A creature source that is not drawn.** `ImpactFrame` leaves
  `caster` undefined for it (`arena-scene.ts:5210-5226`), unlike
  `spentAt`'s `risenGone`. Agony's lit mark at its pulse needs the
  spirit drawn. It is, while it stands.

## Slices

The board cuts in two by what the developer touches:

- **F1, the spirits** (Gaze of Fury, Bloodsong, Destruction, Agony,
  Signet of Spirits: 5):
  - four `SPIRIT_KINDS` entries and their marks;
  - `SPIRIT_SHOOTERS` and `PAYOFF` for Fury (`damage`) and Bloodsong
    (`life-stolen`, with board C's steal back on the spirit's `heal`);
  - `agony` in `SPIRIT_PAYMENTS`, and the pinch on the pulse;
  - Destruction's lid on the departure and its burst match with the
    unique-join rule;
  - Gaze's lay, and the turn on `spent` with a spirit-gone lookup;
  - Signet's gather with `casterBounds`.

  Lane: the spirit renderer. Comes after C1 (#5570: `lidUrn`,
  `quietCrumble`, `mendSpirit`'s stances in the web vocab).

- **F2, the weapon spells** (Aggression, Splinter, Warmonger's, Wailing,
  Nightmare, Fury: 6):
  - `weaponSpell` with six new kinds and tags on board B's plain band;
  - Aggression's wrist wrap;
  - Splinter's shards with `hitBounds`;
  - the two cuts on `interrupted`;
  - Nightmare's steal back with `casterBounds`.

  Lane: the weapon-spell renderer. Comes after C2 (#5571: the steal
  back, and how a new band family enters `weaponSpell`).

## Out of scope

The earlier boards, whose kits this board imports as they are:

- A, the twelve binding rituals (#5478, shipped by #5511 and #5512);
- B, the Communing weapon spells (#5514, slices #5555 and #5556);
- C, the Restoration spirits and weapon spells (#5559, slices #5570 and
  #5571);
- D, the Restoration items, the pact and the leech (#5575, slices #5603
  and #5604);
- E, the hand heals (#5598).

The rest of the Ritualist, by the plan's cut:

- **Channeling board G, the strikes:** Spirit Rift, Spirit Burn, Essence
  Strike, Spirit Boon Strike, Gaze from Beyond, Channeled Strike,
  Wielder's Strike, Spirit Siphon, Ancestors' Rage.
- **Channeling board H, the rest:** Painful Bond, Lamentation, Renewing
  Surge, Grasping Was Kuurong, Cruel Was Daoshen, Destructive Was
  Glaive, Clamor of Souls, Offering of Spirit, Caretaker's Charge.
- **Spawning Power board I:** the enchantments and Weapon of Renewal.
- **Spawning Power board J:** the rest.

Also out of scope: elite cinematics, mechanics, sound, intent and game
code. These are the developer's, on their own cards: the signature
hooks; the `SPIRIT_KINDS`, `SPIRIT_SHOOTERS`, `PAYOFF` and
`SPIRIT_PAYMENTS` entries; `emptyTarget`, `casterBounds` and
`hitBounds` on the arts; a spirit-gone lookup for `spent`; any
`energyGainHits` flag; the aura walk; any wire field.
