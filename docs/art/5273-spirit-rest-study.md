# Channeling, the rest: signature study (Ritualist slice, board H)

The eighth Ritualist slice of the signature visuals epic (#5273), board
H of the ten the Ritualist plan cuts, and the third and last in
Channeling Magic: the three hexes (Painful Bond, Lamentation, Renewing
Surge), the three "Was" item spells (Grasping Was Kuurong, Cruel Was
Daoshen, Destructive Was Glaive) and the three elite spells (Clamor of
Souls, Offering of Spirit, Caretaker's Charge). Board F had the spirits
throw Channeling's shard and board G had the Ritualist throw it
herself. Board H is **what is left**: a foe's hurt tied to spirits and
to time, ashes that burst on the foes round the holder when they fall,
and three elites that pay when the message says they did.

The whole board is one idea: **nothing new is invented: board H is the
family's hex, urn and shard put where the message says.** The hexes are
board B's pin at a seat of their own, the items are board D's urn with
three new lids whose drop pays in board F's shard, and the elites are
board G's hand strike, board F's gather and board E's price. What a
spirit, a corpse or a held item adds shows only as the event it put in
the message (a `damage` on a `marked` hit, `energy`, a `heal` hit on
the caster, `casterPaid`, `knocked`), never as a spirit standing near
or an urn in the hand, as on boards E and G.

Board H on one sheet: `scripts/assets/5273-spirit-rest-study.mjs` draws
`5273-spirit-rest-study.png` (1076 by 5906, 2.63 MiB) with the kit in
`scripts/assets/spirit-rest-vocab.mjs`. That kit imports board G's
`spirit-strike-vocab.mjs`, and through it boards F, E, D, C, B and A,
as each board imports the last. It adds on top: `REST_ITEMS`,
`REST_HEXES`, `REST_CROWNS`, `YOKE_HALF`, `YOKE_Y`, `DRAG_LEN`,
`SPREAD_LEN`, `SPREAD_W`, `restTag`, `yoke`, `drag`, `tap`, `wornHex`,
`pinSettle`, `hexEnd`, `dragBite`, `tapRun`, `restLid`, `heldRest`,
`castRest`, `dropRest`, `spreadEnd` and `spread`. To read apart from,
it adds `airTumble`. One additive change to board D's kit: `heldAshes`'s
lid base and the cast's ash ring are split out as `lidBase` and `ashIn`
so this board's three lids stand on D's base and D's cast ring, and
board D's sheet re-renders byte-identical. No lid D drew is touched and
nothing recolours a board A to G look.

The sheet's rows:

- row 0, the family;
- rows 1 to 9, the nine skills at 1.4 px per unit, four beats each
  (the cast; the land or the hold; the work or the payoff; the end,
  or not);
- row 10, the floors;
- rows 11 and 12, reads apart at 1 px per unit;
- row 13, the stack;
- row 14, the reduced-motion stills.

Numbers are the catalog's at rank 12
(`packages/game-core/src/skills/catalog/ritualist.ts`,
`statuses/ritualist.ts`), checked on `origin/main`.

![Spirit rest study](5273-spirit-rest-study.png)

## Family language

Everything is boards A to G's: the grey-green ash, the iron, the core
tone spent only on the beat the payoff happened, nothing over r+8.
Board H adds three seats, three lids, one streak and one rule.

**The seats.** Board B set the Spirit hex: a pin to the ground, stake
and chain and an iron tag, no hue, no cuff and no band on the foe.
Binding Chains sits round the feet and Dulled Weapon at the weapon
hand. Board H keeps the grammar and moves only the seat, so the five
are five places on one body:

- **The yoke (Painful Bond):** an iron bar 26 u wide across the
  shoulders, 10.5 u over the body centre, wider than the body, lit
  along its top edge, a chain from each end straight down to a stake
  at the body's side. High and wide.
- **The drag (Lamentation):** one chain laid flat on the ground from
  the hem to a stake 20 u behind the foe, a dark ash line under it so
  it reads as lying, the tag on the chain. Low and long. "Behind" is
  away from the caster, flattened to the floor and kept down-screen,
  so the chain trails into view and never hides behind the body.
- **The tap (Renewing Surge):** one chain from the chest down to a
  stake driven ahead of the feet, the tag sitting on the stake's head
  like a cap. Mid and vertical.

Each seat is told by where its iron sits, never by its glyph alone. The
land is board B's: the stakes drive in and the chains draw taut, ash
puffing off each stake as it bites the ground. The end is board B's
500 ms `onBody` end: the chain crumbles to ash from the body down and
the stakes fade.

**The lids.** Board D set the held-ashes language: one urn in the off
hand, told by lid and tag, never by hue; the drop at the hand, the ash
where the message says. Board H puts three lids of its own on D's base
(the flat iron ellipse with its lit rim), each a crown under D's
tallest (the knot's 4.25 urn units), so D's seat clamp holds unchanged:

- **The mallet (Grasping Was Kuurong):** a T, a head on a short post,
  3.35 urn units. The drop knocks down.
- **The crescent (Cruel Was Daoshen):** a wide low two-horned edge
  lying across the lid, 2.4 units.
- **The blade (Destructive Was Glaive):** one tall edge standing off
  centre, leaning, its front edge lit, 4 units.

The two edges are told apart by shape only: wide and low with two horns,
or one tall edge. The tag on the body side repeats the lid as a 5 u
glyph, as D's ten do, so the close read and the far read agree.

**The drop that pays.** Board B's tip and board D's ash out along the
ground at the holder, and board F's shard (9 u by 2 u) standing in each
foe the message hit, thrown from the urn's seat; board A's pin (a stake
and a short chain) at each foe the message knocked, the body flat as
the renderer lays it. No ring and no run from the holder: the drop's
radius is not drawn, who was hit is the message's, and the holder may
have shadow stepped away since.

**The spread (Clamor of Souls).** Board G's hand strike puts the shard
in the targeted foe; out of that foe's chest a straight 7 u by 1.6 u
streak of ash runs toward each other foe the message hit, board F's
shard standing in each, pointing away from the struck foe. Straight,
single and grey, never a jagged hop, although the sim's type is
lightning. The origin is a struck body: that tells it from
Destruction's urn mouth, Spirit Rift's lens and a drop's fallen urn.

**The hex's own payoff on its own iron.** Lamentation's 42 is the drag
bite: the laid chain lights along its length, ash is thrown up off it
and the tag lights. Renewing Surge's pulse is the tap run: a core point
at the chest spends itself into flakes running down the chain into the
stake, a puff as they arrive. One size for every hit; never the amount.

**The rule.** A payoff shows only when its event is in the message.
"If a spirit is near", "if the caster holds an item", "if a corpse is
within earshot" are the sim's; the board reads `damage` on a `marked`
hit, `energy`, a `heal` hit on the caster, `casterPaid` and `knocked`,
and draws nothing when they are absent.

The palette is `SPIRIT`'s and nothing else: iron `#222a24` and iron lit
`#b4cfae` for the seats, the lids and the tags' glyphs; ash `#8a9088`
for the spread, the shards, the drag's line and the tags' discs; ash
dark `#4c524d` under-strokes; ash pale `#c9cfc4` for the dark-floor rims;
green `#76c96f` and core `#eaffe4` the renderer's, spent on a lit tag,
a lit rim, the chest point and the hand's point. Violet, pink and the
pale blue-white appear only in the reads-apart rows, for the
Necromancer's, the Mesmer's and Air's.

## The nine

Numbers at rank 12.

| Row | Skill                  | Type, target         | Cost, cast, recharge | The work                                                               | The payoff lit, or not                                                      |
| --- | ---------------------- | -------------------- | -------------------- | ---------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| 1   | Painful Bond           | hex, single foe      | 15, 1 s, 12 s        | 18 s on the target and each foe within 81; +18 inside spirit attacks   | none: the +18 has no event, cut; the yoke worn and board F's shard show     |
| 2   | Lamentation            | hex, single foe      | 10, 1 s, 15 s        | 17 s, −2 pips, on each foe within 81; 42 if a spirit or corpse is near | the drag bite on a hit both `marked` and `damage` ≥ 1; else nothing         |
| 3   | Renewing Surge         | hex, single foe      | 5, 1 s, 15 s         | 8 s; 10 each second; on any end 6.6 Energy to the source               | the tap run on each pulse message; board F's gather at the hand on `energy` |
| 4   | Grasping Was Kuurong   | item spell, **self** | 15, 1.5 s, 25 s      | held 51 s; on the drop, 63 and knockdown 2 s to every foe within 109   | the shard in each foe hit; board A's pin at each foe `knocked`              |
| 5   | Cruel Was Daoshen      | item spell, **self** | 15, 2 s, 30 s        | held 51 s, 10% armour penetration; on the drop, 71 to foes within 81   | the shard in each foe hit; the 10%: cut                                     |
| 6   | Destructive Was Glaive | item spell, **self** | 10, 1 s, 10 s        | held 54 s, the same 10%; on the drop, 71 to foes within 109            | as Cruel; told from it by the lid, not by the drop                          |
| 7   | Clamor of Souls        | spell, single foe    | 10, 1 s, 8 s         | 54 to the target and each foe within 81; 10 Energy if spirit or item   | the spread on each non-`targeted` hit; board F's gather on `energy`         |
| 8   | Offering of Spirit     | spell, **self**      | 3, ¼ s, 15 s         | 15.2 Energy; sacrifice 17% first if no spirit is within earshot        | the gather on `energy`; board E's price on `casterPaid`; no spirit drawn    |
| 9   | Caretaker's Charge     | spell, single foe    | 5, 1 s, 4 s          | 72; if the caster holds an item, 7 Energy and a 41 heal on the caster  | the gather on `energy`; board C's climb at the caster's `healed` hit        |

Catalog lines: Painful Bond `catalog/ritualist.ts:1275`, Lamentation
`:1318` (the conditional 42 at `:1351-1373`), Grasping Was Kuurong
`:1697`, Cruel Was Daoshen `:1800`, Destructive Was Glaive `:1834`,
Clamor of Souls `:3254` (the splash and the Energy at `:3279-3308`),
Renewing Surge `:3353`, Offering of Spirit `:3472` (the sacrifice at
`:3497-3509`), Caretaker's Charge `:4138` (the item payoff at
`:4162-4186`). The statuses: `painful-bond` `statuses/ritualist.ts:231`
(`damageFromSpiritAttacks: 18`), `lamentation` `:236` (`healthPips:
-2`), `grasping-was-kuurong` `:415-436`, `cruel-was-daoshen`
`:461-482`, `destructive-was-glaive` `:484-505`, `renewing-surge`
`:866-897` (the pulse and the `ends` trigger to the source).

All nine have `projectile: undefined`. Clamor of Souls, Caretaker's
Charge and the two edges' drops deal `lightning`; the type is not on
the wire (`wire.ts`: a `damage` event carries target, amount and crit),
so no look keys on it, and nothing on the board is electric. Five of
the nine are elite; elite cinematics are out of scope. The cut is by
`type`, not by `elite`: Cruel Was Daoshen is here with the two elite
items because it is an item spell.

Row by row:

- **Row 1, Painful Bond.** The cast: board B's lay (`GROUND_LAY`) runs
  along the ground toward the target, nothing on any foe yet; the
  message is one `cause: "skill"` entry with `area` at the target
  (radius 81), so `ImpactFrame.at` is the target's centre. The land:
  the yoke's two stakes drive in at the sides and the bar settles across
  the shoulders on the target and on each foe near it the message
  hexed (`marked`). Worn 18 s: the bar, lit along its top edge, a chain
  down each side. Bloodsong shoots the bearer: board F's shot and
  shard, the float the renderer's. The +18 joins the blow inside the sim
  (`simulation.ts:10297-10313`, `bonus: blow.bonus + fromSpirit`) and
  leaves no event: the look adds nothing, and the bar says the hurt is
  bigger. **Cut.** The end, at 18 s or removed: the chains crumble to
  ash from the body down, the stakes fade.
- **Row 2, Lamentation.** The same lay and the same message shape. The
  land, with a spirit or a fresh corpse within earshot: a `damage` on
  each foe in the same message as its `status-applied`, so each hit is
  `marked` and has `damage` ≥ 1, and the drag bites on it. Without:
  the seats settle and nothing bites, and that is true. Worn 17 s: the
  chain on the ground behind. The −2 pips are the renderer's bar
  (`wire.ts` `healthPips`); the board draws nothing for them. The end
  as row 1.
- **Row 3, Renewing Surge.** No area: the lay to the one foe, the tap
  settling at the front. Each second a message under
  `ritualist.renewing-surge` from the Ritualist with one `damage` on
  the bearer and no `skill-used`, no `marked`: the tap run, keyed as
  Binding Chains' `bitten` is. The end, run out or removed: the
  bearer's plain `onBody` end, and none when the bearer died (the
  renderer forgets a dead body's ends; the Energy message below still
  comes); separately a message under the same id from the Ritualist with
  only an `energy-gain` on her (`energy` true, no hits, `onCaster`
  false): board F's gather closes on her hand with `energyOnly` and
  `casterBounds`, wherever she stands. Never a thread from the bearer:
  no event joins them. A full or dead Ritualist: no message, nothing
  drawn.
- **Row 4, Grasping Was Kuurong.** The cast as board D's: ash gathers
  into the off hand, the urn condenses there, the mallet lid shutting
  last. An item spell drops the held ashes first
  (`simulation.ts:6245-6250`); that drop is its own message, drawn on
  the earlier item's art. Held 51 s: board B's urn in the off hand,
  board D's seat clamp, the mallet on the lid and the mallet tag on the
  body side. The drop, by another item spell, a weapon swap, the Drop
  button, a shadow step or taking a flag (all `#dropAshes`,
  `simulation.ts:3899`), or by the 51 s running out on the status's
  own clock:
  the plain `onBody` end at the holder (the tip, the ash out), and a
  separate message under the item's id with `damage` and `knocked-down`
  on each foe within 109 of the holder: the shard in each from the
  urn's seat, board A's pin at each foe `knocked`, the body flat. No
  `area` on the message (no `logsArea`): no centre, no ring. A drop
  with no foe within 109: no payout message, the urn and its ash alone.
  The holder dying: the sim ends the item with the rest (`endAll`,
  `simulation.ts:10790`), so the payout message still comes, shards and
  pins and all, but the renderer forgets a dead body's `onBody` ends
  (`arena-scene.ts`, `onBodyEnds.forget`): no tip and no ash out at
  the corpse.
- **Row 5, Cruel Was Daoshen.** The same cast with the crescent lid
  shutting last: the three items share the cast and the hold, as board
  D's ten do, and are told apart only by lid and tag. The 10% armour
  penetration leaves no event and gets no look: **cut**; the urn in the
  hand is the tell. The drop: the same tip and ash out, the shard in
  each foe within 81. No knockdown, so no pin. A strike cast while
  Daoshen is held is board G's strike, the float a little bigger.
- **Row 6, Destructive Was Glaive.** The blade lid, the tallest of the
  three at 4 urn units, under D's knot (4.25), so the seat clamp is
  D's. The drop pays the shard in each foe within 109. Cruel's 81 and
  Glaive's 109 are not drawn: the two drops look the same, and the lid
  worn a moment before told them apart. At game zoom the shards
  standing in the foes are 9 u strokes and read; the fallen urn reads
  as a grey mark; the lid on the ground does not read and does not
  need to.
- **Row 7, Clamor of Souls.** Board E's hand cast toward the target.
  The land: board G's release at the hand and the shard in the
  `targeted` foe; then out of that foe's chest the spread to each other
  hit, board F's shard standing in each. The join is on `targeted`
  inside one message, never on time; the splash is an effect, not
  `skill.area`, so there is no `area` and `at` is the first hit's feet.
  Farther foes may lie past `bounds`: the art needs `hitBounds`. With
  `energy` in the message: board F's gather closes a ring on the
  casting hand, with `casterBounds`, as Essence Strike's does. Whether
  a spirit or a held urn paid is not on the wire; the urn in the hand
  says it when it was the urn, and otherwise nothing says. A full
  caster gains nothing and the look may say nothing: true.
- **Row 8, Offering of Spirit.** Board E's hand cast at the caster
  (`onCaster`, `playsAtCaster`): the hand raised before her, no lay and
  no flight. On `energy`: board F's gather, ash closing a ring onto the
  hand from nowhere and the core point forming there, as Signet of
  Spirits' does. On `casterPaid` > 0 (a `sacrifice` on the caster, no
  hit): board E's price at the hem, board D's take read at the caster,
  ash off her hem and the ground under her darkened, three flakes
  leaning low. Never sized by the 17%. `casterPaid` is 0 exactly when a
  spirit of any team stood in earshot, so the price's absence is the
  board's spirit read, as Spirit Light's is on board E. With a spirit
  near: the gather alone, no price, and the spirit is scenery.
- **Row 9, Caretaker's Charge.** Board E's hand cast toward the foe,
  the held urn (if any) still in the off hand: the hold is the only hint
  of what the land will pay, and the look never reads it. The land:
  board G's hand strike, the release at the hand and board F's shard in
  the foe. With `energy` and a `heal` hit on the caster (a `heal` makes
  a hit even on the caster, `combat-feedback.ts:391-394`): board F's
  gather on the hand with `casterBounds`, and board C's mend climb at
  the caster, who is a hit past `bounds`, so with `hitBounds`. No run
  between foe and caster. A caster at full Health heals nothing and
  gets no climb. Without an item: the plain strike, drawn by **board
  G's own call**, the one Spirit Burn's land makes (the release at the
  hand, the shard in the foe), with nothing of this board's kit in the
  frame: the two differ only by what the foe loses and what the caster
  gains, which the floats and the gather already say. A plain
  Caretaker's is a plain hand strike, and that is true.

## Reads apart

Row 11, at 1 px per unit:

- **Five Spirit hex seats, one foe each, against a Necromancer's and a
  Mesmer's.** Binding Chains: three stakes round the feet. Dulled
  Weapon: one stake 20 u out at the hand side, with the blade. Painful
  Bond: a 26 px bar across the top of the body. Lamentation: a 20 px
  chain on the ground behind. Renewing Surge: one chain down the middle
  to a stake in front. Each is told by where its iron sits: high and
  wide, low and long, mid and vertical, round the feet, out at the
  hand. No cuff and no band on any. The Dark hex pools violet smoke;
  the Mesmer's hangs pink charms at the head.
- **The five stacked on one foe, and board H's three alone.** Stacked,
  the yoke's bar is still the highest iron and the drag the only iron
  on the ground outside the body, so both read; the tap and Dulled's
  chain cross at the front and are told by the blade and the stake's
  distance. Five hexes on one body is the renderer's hex arc's job,
  not the seats'. The three alone read as three places: top, ground,
  front.
- **Renewing Surge's pulse against Binding Chains' bite**, the same
  rule (a `damage` on a foe with no `marked`). The bite lights the
  shackle tag at the chest and draws the chains taut; the tap run
  leaves the tag alone and sends ash down the chain into the stake from
  a core point at the chest. A light at the chest against a run down
  the front: apart at 1 px/u by where the motion is.
- **Two awkward bodies.** A knocked foe wearing the yoke: the bar stays
  at the body's top in screen space and board A's pin (Kuurong's
  knockdown) sits at its feet; nothing of the hex moves with the fall,
  as nothing of Binding Chains does. A foe facing up the screen: the
  drag is flattened to the floor and kept down-screen, so the chain
  trails into view.

Row 12, at 1 px per unit:

- **Fourteen held urns.** Board H's three, Vorizun's plain lid and
  board D's ten. At 1 px/u the lids are 7 u wide and the close read;
  the tags on the body side are the far read, as board D set. The
  mallet's T, the crescent's U and the blade's slash are each one stroke
  apart from D's ten glyphs; the mallet and Vorizun's knob are the
  nearest pair, told by the T's bar.
- **The drops.** Kuurong's drop (shards in two foes, pins at their
  feet, the bodies flat) against board D's Kaolai drop (the settle on
  each hurt party member, no shard) and against Clamor's spread (shards
  out of a standing foe, not off a fallen urn). Glaive's drop with no
  foe near: the urn and its ash alone. A drop is told from a spread by
  the fallen urn and by who wears the shards: foes round a holder, or
  foes round a struck foe.
- **Four ways shards reach several foes.** Clamor: out of the struck
  foe's chest, the hand's release behind it. Destruction (board F): the
  lid blown off a spirit's urn, shards flying level from the mouth.
  Spirit Rift (board G): out of a lens in the ground. Air's Chain
  Lightning (`signatures/elementalist.ts`): a jagged pale bolt hopping
  foe to foe. Clamor's are straight and grey and start at a body, never
  at an urn, a lens or the sky.
- **Kuurong's knockdown against Air's tumble.** Board A's pin, a stake
  and a short chain at the knocked foe's feet, iron and ash; Air
  (`air-statuses.ts` Gust, `air-areas.ts` Whirlwind) lays three fading
  pale wind streaks pointing away from the gust. Earth's knockdowns are
  their own boards' cracks in the ground; none has iron.
- **Offering of Spirit against Spirit Light, Signet of Spirits and
  Essence Strike.** Offering: the gather on the hand and the price at
  the hem. Spirit Light (board E): the price at the caster and the
  heal's run to an ally. Signet of Spirits (board F): the gather alone,
  no price ever. Essence Strike (board G): the gather with a shard in a
  foe. Four looks from two shapes, told by which of the two is there
  and whether a foe wears a shard.

## The stack

Row 13: the card's four stacks.

- **Caretaker's Charge cast with Destructive Was Glaive held, then
  Grasping Was Kuurong cast.** Three messages in a second, drawn on
  three arts. Caretaker's: the shard, the gather on the hand, board C's
  climb at the caster. Then Kuurong's cast: the sim drops the held
  ashes first, so Glaive's urn tips, its ash runs out and its payout
  puts shards in the two foes round the holder; and Kuurong's own cast
  message has board D's ash gathering into the now empty hand, the
  mallet urn not yet formed. Nothing is paired by time: each art draws
  its own message.
- **Lamentation and Painful Bond on the same two foes while Bloodsong
  shoots one.** The yoke at the top of each body and the drag on the
  ground behind each: two seats a body at two heights, and both still
  read. The shot and the shard are board F's; Painful Bond's +18 inside
  the shot has no event and adds nothing. Two hexes on one body is also
  the renderer's hex arc's.
- **Renewing Surge ending while Offering of Spirit lands.** Two
  `energy-gain` messages at one Ritualist in one second, each with
  board F's gather on the hand (`energyOnly` for the hex's end): two
  rings at two radii closing on one point, two floats. Offering's
  `casterPaid` adds board E's price at the hem. The far bearer's end is
  its own `onBody` end; no thread between them. Recommend, as board G
  did for Essence Strike after Signet of Spirits, that the second
  gather restarts the ring rather than doubling the flakes.
- **Clamor of Souls into two foes standing in an opening Spirit Rift.**
  The hand's release, the spread out of the targeted foe into the
  second, and board G's rift burst out of the lens into both, in the
  same second. Four shards on two bodies: the lens's two point up out
  of the ground, the hand's and the spread's lie along the floor. The
  floats carry the amounts; the arts share only the shard.

## Floors

Row 10: the kit (a yoke, a drag with its bite, a held blade, a drop's
shard and a spread) on the four shipped floors, rimmed ash on the dark
two (#5289).

- **Heavenly ground `#e8dfc8`:** iron is darker than any floor, so the
  five seats read everywhere by their stakes, chains and bars; the ash
  under the drag, the release and the spread read as grey strokes on
  pale stone, the dark under-strokes carrying them. The lid's lit rim is
  the lightest thing on the urn.
- **Wet sand `#878472`:** the risk, as on every Spirit board. The ash
  shares the sand's value, so the spread and the release are carried by
  their dark under-strokes and the core at the chest and the hand; the
  drag's ground line nearly vanishes and the chain and stake carry the
  seat. Iron holds.
- **Training ground `#353926`, rimmed:** the pale rim on every flake
  keeps the drag's bite, the release and the spread off a floor they
  would otherwise sink into. The iron seats are darker than the floor
  and read by their lit faces and the tags' ash discs, as board B's do.
- **Hall `#3a3834`, rimmed:** the darkest shipped floor. The drag's
  dark ground line is lost and the chain lying on it is what reads; the
  yoke's bar reads by its lit top edge; the shards by their pale edges.
  The study accepts that and lets the renderer's rimmed flag (#5289)
  carry the rest.

## Reduced motion

Row 14: every beat is its last frame. Nothing drives in, tips, runs or
falls.

- **A hex:** the lay is laid whole at the cast and the seats appear
  seated, stakes in and chains taut, with no drive-in; the end removes
  them at once without the crumble. The worn look is a still already,
  so the hexes lose nothing. The drag bite and the tap run are laid at
  their end state, the chain lit or the ash at the stake.
- **A drop:** the urn is on the ground at once, its ash out, and every
  shard and every pin is standing in the same frame the payout message
  arrives; no tip, no run-out, no drive. The knocked bodies are the
  renderer's.
- **Clamor:** the release and the spread's streaks drawn at their
  thinned end state, the shards standing, the gather's ring closed on
  the hand. Nothing moves and everything the message said is on the
  screen.
- **Offering:** with an urn held, the gather closed on the hand and the
  price scattered at the hem, both at their end state; the hold is a
  still already. Caretaker's Charge and Renewing Surge's end are board
  G's and board F's stills.

## For the renderer

Checked against `origin/main`: game-core,
`packages/game-session/src/wire.ts`, and in `apps/web/src/render/`
`combat-feedback.ts` and `skill-signatures.ts` (hooks `cast`, `impact`,
`onBody`; no `projectile`, which none of the nine has, and no
`groundPulse`, which none needs). The rules:

- Every look keys on a frame field or a snapshot, never on time and
  never on an amount.
- No look pairs two messages by time. An item's cast and its drop,
  Renewing Surge's cast, its pulses and its end, are separate messages.
- "If a spirit, a corpse or an item is near" is never computed on the
  client (below).
- The study adds no wire field. Web-only plumbing that reads wire events
  and snapshot fields is fine.
- `damage`, `healedFor`, `casterPaid` and `burnSeconds` never scale
  anything. Painful Bond's 18; Lamentation's 42 and −2 pips; Renewing
  Surge's 10 a second and 6.6; the drops' 63, 71 and 71 and Kuurong's
  2 s; the 10% armour penetration; Clamor's 54 and 10; Offering's 15.2
  and 17%; Caretaker's 72, 7 and 41; and every duration belong to the
  bars, the pips and the floats.

**On `origin/main` today.** None of the nine has a signature:
`signatures/ritualist.ts` holds board A's twelve, board B1's six, board
B2's five (`spirit-hexes.ts`: `BINDING_CHAINS`, `DULLED_WEAPON`,
`MIGHTY_WAS_VORIZUN` and the two odd ones) and board C1's five, and
nothing under `render/` names the nine except the six status icons
(`status-icons.ts`). Every one of them plays the generic impact, and the
three items wear nothing in the hand. Board B2's `MIGHTY_WAS_VORIZUN`
is the one held urn on main, and the B2 hexes' `GROUND_LAY` and
`bearerArt` are the one Spirit hex code on main. Boards D to G's slices
are not on main (D1 #5603, E1 #5618, F1 #5635, F2 #5636 open; G not yet
cut): `heldAshes`, `lid`, `castAshes`, `handCast`, `price`, `shardIn`,
`gather` and `release` are not in the web code yet. Board C1's `mend`,
`lidUrn` are (#5570, `spirit-mend-vocab.ts`).

**"If a spirit is near" is never computed on the client.** Lamentation
tests `caster-spirit-or-corpse-within` (`effects.ts`), Clamor of Souls
`caster-spirit-within` or `caster-holds-item`, Offering of Spirit
`caster-no-spirit-within`, Caretaker's Charge `caster-holds-item`.
Which spirit, corpse or item counted is not on the wire, and a client
earshot check copies the sim and would be wrong across floors and
deaths. The look keys on the event: a `damage` on a `marked` hit
(Lamentation), `energy` (Clamor, Caretaker's, Offering), a `heal` hit on
the caster (Caretaker's), `casterPaid` (Offering). The event can be
missing although the condition held: a full caster gains nothing and
`gainEnergy` sends nothing (`effects.ts:784-803`); a caster at full
Health heals nothing. Then the look says nothing, and that is true.

**Two payoffs have no event, and are cut:**

- **Painful Bond's +18** joins the spirit's shot in the same blow
  (`simulation.ts:10297-10313`). Reading "the shooter is a spirit and
  the foe wears Painful Bond" to say the bonus landed copies the sim.
  The bond's worn look and board A's or F's shard on the shot are what
  shows.
- **Cruel's and Destructive's 10% armour penetration** while held: no
  event. The urn in the hand already shows it.

**How the work arrives:**

- **No flight.** All nine have `projectile: undefined`. Clamor's and
  Caretaker's throw is drawn inside `impact` from `ImpactFrame.caster`
  (`skill-signatures.ts`), board G's release.
- **A single-foe cast** is one `cause: "skill"` message: `skill-used`
  on the foe, its hits, the aimed one marked `targeted`
  (`combat-feedback.ts`). Recommend no `emptyTarget` on the board.
- **An area cast keeps its centre.** Painful Bond and Lamentation have
  `skill.area` with `origin: "target"`, so their message carries `area`
  at the target, radius 81 (`simulation.ts`, kept by `wireCombat`), and
  `ImpactFrame.at` is that centre. Clamor's `splash` is an effect, not
  `skill.area`: **no `area`**, so `at` is the first hit's feet and the
  target is told by `targeted`.
- **Hits and counts** (`combat-feedback.ts`): a `status-applied` with
  an `onBody` look sets `marked`; `ownStatusesOf`
  (`skill-signatures.ts`) finds all six statuses (three hexes, three
  items), so no aura-walk gap. A `damage` makes a hit with `damage` +1;
  a `knocked-down` sets `knocked`. An `energy-gain` on the caster sets
  `energy`; a strike with no hit plays at the caster only when
  `onCaster`, or with `energyOnly` on the art when it only gave Energy
  (`playsAtCaster`). A `heal` makes a hit with `healed` +1, **on the
  caster too**: `heal` has no caster exclusion. A `sacrifice` on the
  caster adds to `casterPaid` and makes no hit.
- **A tick's entry with no events is dropped** (`wire.ts`).

**Per skill:**

| Skill                  | What the sim does                                                                                                                                      | What the look can read                                                                                                                                                                                                                                                                         | The look, and the flag                                                                                                                                                                                            |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Painful Bond           | `painful-bond` 18 s on the target and each foe within 81; +18 inside each spirit shot that hits a bearer                                               | the cast: `skill-used` on the target, `status-applied` on each foe (`marked` once an `onBody` art exists), `area` at the target. Worn: the status in the snapshot. The +18: nothing                                                                                                            | the lay, the yoke settling on each marked foe, the worn look, board B's end. The +18: **cut**                                                                                                                     |
| Lamentation            | `lamentation` 17 s (−2 pips) on each foe within 81; 42 `typeless` to each when a spirit of any team or a fresh corpse is within earshot of the caster  | as Painful Bond, plus a `damage` on each foe **only** when the condition held, in the same message. The pips are the renderer's bar                                                                                                                                                            | the lay, the drag settling, worn, end. The 42: the drag bite at each foe whose hit is both `marked` and `damage` ≥ 1. Which of spirit or corpse: **cut**. Nothing for the pips                                    |
| Renewing Surge         | `renewing-surge` 8 s; a `pulse` each second (first at 1 s, none past the duration): 10 from the source; on **any** end 6.6 Energy to the source        | the cast: `status-applied` (`marked`). Each pulse: a message under the hex's id from the Ritualist, one `damage` on the bearer, no `skill-used`, no `marked`. The end: the plain `onBody` end; separately a message from the Ritualist with only `energy-gain` on her                          | the tap, worn, end. The pulse: the tap run on a hit with `damage` ≥ 1 and no `marked`, as `bitten`. The Energy: board F's gather at her hand with `energyOnly` and `casterBounds`. Never a thread from the bearer |
| Grasping Was Kuurong   | held 51 s; on its end by any `#dropAshes` path, 63 and knockdown 2 s to every foe within 109 of the holder                                             | the cast: `skill-used` on the caster (`onCaster`), `status-applied`. Held: the item in the snapshot. The drop: the plain `onBody` end. The payout: a message under the item's id from the holder, `damage` and `knocked-down` per foe hit, no `area`, no `skill-used`. No foe near: no message | board D's cast, the mallet urn, board D's drop. The payout: the shard in each foe hit, board A's pin on `knocked`. No ring, no run. The lit tag on a paying drop needs board D's `paid` end flag (D1)             |
| Cruel Was Daoshen      | held 51 s; 10% armour penetration on Ritualist skills while held (no event); on its end, 71 to every foe within 81                                     | as Kuurong, `damage` only                                                                                                                                                                                                                                                                      | as Kuurong without the pin. The 10%: **cut**                                                                                                                                                                      |
| Destructive Was Glaive | held 54 s; the same 10%; on its end, 71 to every foe within 109                                                                                        | as Cruel                                                                                                                                                                                                                                                                                       | as Cruel. Cruel and Destructive are told apart by the lid, not by the drop: the 81 and 109 are not drawn                                                                                                          |
| Clamor of Souls        | 54 to the target and each foe within 81 of it (`splash`, `includesCentre`); 10 Energy once when a spirit is within earshot or the caster holds an item | `skill-used` on the target; `damage` on each foe, the target's hit `targeted`; `energy` when Energy came. No `area`                                                                                                                                                                            | the release and the shard in the targeted foe; the spread into each other hit, one message, a join on `targeted`; the gather on `energy` with `casterBounds`; `hitBounds` for far foes. Spirit or item: **cut**   |
| Offering of Spirit     | if no spirit of any team is within earshot, sacrifice 17% of max Health; then 15.2 Energy                                                              | `skill-used` on the caster (`onCaster`, `playsAtCaster`); `sacrifice` so `casterPaid` > 0 only when no spirit was near; `energy` when Energy came                                                                                                                                              | board E's cast at the caster; the gather on `energy`; board E's price on `casterPaid`. Full Energy and a spirit near: the cast alone, and that is true                                                            |
| Caretaker's Charge     | 72; if the caster holds an item, 7 Energy and a 41 heal on the caster                                                                                  | `damage` on the foe (`targeted`, the first hit, so `at` is the foe); with the item, `energy` and a `heal` hit **on the caster** (`healed`) when it was hurt                                                                                                                                    | the release and the shard; on `energy` the gather at the hand; at the caster's `healed` hit board C's climb, with `hitBounds`. Without an item, board G's plain strike, the same call                             |

**Known, checked:**

- A Renewing Surge of 8 s pulses at 1 s, 2 s, … up to and including
  8 s when the end falls on the pulse's own tick (`status.ts`, "none
  past the duration"): eight, as the caption says; the look reads
  messages and draws no count.
- The end's `energy-gain` message reaches the wire with `casterId` the
  Ritualist and no hit (the trigger's `target: "source"`, which `parties()` in `triggers.ts` turns into caster and target both the source), so
  `energyOnly` is what plays it at her hand; `wire.ts` drops only
  entries with no events at all.
- Painful Bond's and Lamentation's cast message keeps its `area`
  (`wireCombat`) and plays at the target's centre.
- Clamor's hits are ordered nearest-first from the target's spot
  (`effects.ts`), so the target is first only because it stands at
  distance 0 and a foe on the same spot would tie; the look keys on
  `targeted`, not on order.
- A drop's payout message is a `cause: "skill"` message under the
  item's skill id with the holder as caster, so `signatureStrikeOf`
  hands it to the item's `impact` art, and the cast message (`onCaster`
  true) is told from it by `skill-used`, as board D found. A
  `#dropAshes` drop ends the status without a `status-expired`; a
  run-out logs one; either way the holder's `onBody` end plays. The
  holder's death is neither: `endAll` fires the item's `ends` trigger,
  so the payout arrives, but `OnBodyEnds.forget` drops the dead body's
  tip. Renewing Surge's bearer dying is the same: the Energy message,
  no end on the body.
- Caretaker's `heal` on the caster makes a hit (`combat-feedback.ts`)
  and so needs `hitBounds`, not `casterBounds`, for the climb.

**Needs the developer, on their own card:** the signature hooks for the
nine; `casterBounds`, `hitBounds` and `energyOnly` on the arts; board
D's `paid` end flag on the item `onBody` art (D1); any `logsArea` on
the drops (the study recommends none); any wire field.

## Decisions

The card's recommendations, taken as the architect signed off:

- **Nothing new is invented.** Every look on the board is an earlier
  board's shape at a new seat, with a new lid, or keyed on a new event.
  The kit adds seats, lids and the spread, not a new mark language.
- **The three hexes are told by seat, not by glyph.** High and wide,
  low and long, mid and vertical, next to board B's feet and hand. A
  2 to 3 px glyph does not read at 1 px/u (boards A to G's lesson);
  26 u, 20 u and a body-high chain do.
- **The three lids share one urn and one hue** (board D's rule) and are
  told by silhouette, every crown under D's clamp. Never edit a lid D
  drew: the three stand on D's base through `lidBase`, additive.
- **"If a spirit, a corpse or an item is near" is drawn only from its
  event.** No spirit lights, no earshot check, no reading of the held
  urn to predict a payoff.
- **The two no-event payoffs are cut.** Painful Bond's +18 and the two
  edges' 10% armour penetration; the worn look and the held urn already
  show the condition.
- **The drops pay in board F's shard at the foes, never a ring or a fan
  of the board's own.** The radii are not drawn; who was hit is the
  message's; no run from the holder, who may be elsewhere.
- **Clamor's spread starts at the struck foe.** That origin, and
  straight grey streaks, tell it from Destruction, Spirit Rift and the
  drops, and from Air's jagged hop. Nothing on the board is electric.
- **Kuurong's knockdown is board A's pin.** Iron and ash at the feet,
  never Air's streaks or Earth's cracks.
- **Offering of Spirit is the gather and board E's price.** The price's
  absence is the spirit read; nothing is drawn for a spirit standing
  near.
- **A plain Caretaker's Charge is board G's plain strike, drawn by
  board G's own call.** No tell is given: a tell for "no item held"
  would mark the skill's weaker case, and the stronger case is already
  told by the gather and the climb.
- **The cast is board B's lay for the hexes, board D's ash-in for the
  items and board E's hand cast for the elites.** The skill reads apart
  at the land, not in the hands.
- **No `emptyTarget` on the board.**

## Open points

- **The drag on a foe facing up the screen.** The kit flattens the
  direction to the floor and keeps it down-screen (row 11, fourth
  panel). If the slice finds the chain crossing a foe's bar at some
  facing, the fallback is to shorten `DRAG_LEN` toward 14 u, never to
  lift the chain off the ground.
- **The yoke at r+8.** The bar's top edge sits 1.1 u under the bar line
  by construction (`YOKE_Y`); the script fails the render if any facing
  crosses. The slice keeps the same guard in the web kit.
- **The lit tag on a paying drop.** Needs board D's `paid` end flag,
  which D1 (#5603) lands. Until then the drop's tag falls unlit and the
  shards in the foes carry the payoff; nothing is lost but a highlight.
- **Two gathers at one hand in one second** (row 13, third panel). The
  study recommends restarting the ring, as board G did; the slice
  decides in `gather`'s web port.

## Slices

The board cuts in two by what the developer touches:

- **H1, the hexes and the hand strikes** (Painful Bond, Lamentation,
  Renewing Surge, Clamor of Souls, Caretaker's Charge: 5). The three
  hexes on board B2's `GROUND_LAY` and `bearerArt` with their own
  seats; Lamentation's bite on `marked` + `damage`; Renewing Surge's
  tap run and its end's gather with `energyOnly` and `casterBounds`;
  Clamor's spread on `targeted` with `hitBounds`; Caretaker's gather
  and climb with `hitBounds`. Comes after G's first slice (the release
  and the shard) and F1 (#5635, `gather`). Lane: the Ritualist signature
  table (`signatures/ritualist.ts`).
- **H2, the ashes and the offering** (Grasping Was Kuurong, Cruel Was
  Daoshen, Destructive Was Glaive, Offering of Spirit: 4). Three lids
  and tags on the held urn, the cast, the drop, the shard payout at each
  foe hit and Kuurong's pin on `knocked`; Offering's gather and price.
  Comes after D1 (#5603: the lids, `castAshes`, the drop and `paid`),
  E1 (#5618: `price`) and H1 (the same file).

## Out of scope

The earlier boards, whose kits this board imports as they are: A
(#5478, PR #5509), B (#5514, PR #5543), C (#5559, PR #5565), D (#5575,
PR #5580), E (#5598, PR #5611), F (#5620, PR #5625) and G (#5633,
PR #5639). The rest of the Ritualist by the plan's cut:

- **Spawning Power board I:** the enchantments and Weapon of Renewal
  (12).
- **Spawning Power board J:** the rest (13), Energetic, Attuned and
  Anguished Was among them, which take board D's urn and this board's
  lid rule as they are.

Elite cinematics, mechanics, sound and intent are out of scope, and so
is game code. The developer's, on their own cards: the signature hooks;
`casterBounds`, `hitBounds` and `energyOnly` on the arts; board D's
`paid` flag; any `logsArea` on the drops; any wire field.
