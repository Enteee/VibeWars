# Communing, the weapon spells: signature study (Ritualist slice, board B)

The second Ritualist slice of the signature visuals epic (#5273), board
B of the ten the Ritualist plan cuts: the rest of Communing. Brutal,
Ghostly, Guided, Sundering and Vital Weapon and Weapon of Quickening lay
a spirit's power on an ally's weapon; Binding Chains and Dulled Weapon
are hexes that pin a foe's feet or blade; Armor of Unfeeling is the
caster's own crust; Mighty Was Vorizun is the first item spell, the
ashes held in the hand; Signet of Ghostly Might is a collar on a
summoned creature. With board A's twelve these are all 23 Communing
skills in the catalog. The board is the first in the epic to draw a
**weapon spell**, so beside extending board A's language it sets the
weapon-spell language (the chain laid to the hand, the cuff, the band on
the blade, the tag, the shed) that Restoration board C, Channeling board
F and Spawning board I reuse, and the **held ashes** that Restoration
board D's and Channeling board H's "Was" items reuse.

Board B on one sheet: `scripts/assets/5273-spirit-weapons-study.mjs`
draws `5273-spirit-weapons-study.png` (1076 by 5711, 2.21 MiB) with the
kit in `scripts/assets/spirit-weapon-vocab.mjs`, which imports board A's
`spirit-study-vocab.mjs` (the `SPIRIT` palette, `flake`, `ashDrift`,
`ashGather`, `chain`, `stake`, `urn`, `mark`, `crumble`) and the Steel
kit's hand and weapon pose, and adds on top: `lay` (the chain to a
body), `cuff`, `tag`, `ashBand`, `wornWeapon`, `settle`, `shed`,
`staked`, `pinnedBlade`, `shell`, `heldUrn` and `collar`. Nothing in it
recolours board A. Rows 0 to 11 are the family and the eleven skills at
1.4 px per unit, four beats each; rows 12 to 14 are the floors, the
reads-apart and the stack with the reduced-motion stills. Numbers are
the catalog's at rank 12 (`packages/game-core/src/skills/catalog/
ritualist.ts`, `statuses/ritualist.ts`), checked on `origin/main`.

![Spirit weapons study](5273-spirit-weapons-study.png)

## Family language

**Spirit binds a power to a living body.** Board A called a dead thing
out of the air and pinned it to the ground. Board B binds the same
spirit to someone who is already standing: an ally's weapon hand, a
foe's feet or blade, the caster's own shoulders or off hand, a summoned
creature's hem. Spirit still condenses inward and settles, and iron
still binds; what changes is where the chain ends.

- **The lay goes to the hand.** A weapon spell's cast is board A's bind
  turned on an ally: from the caster's hand a chain of iron links is
  laid through the air toward the bearer's weapon hand, one link a sixth
  of the cast, six at the full cast, while ash condenses onto the blade.
  Released, the chain snaps taut, the last link flashes core, and the
  cuff shuts. Interrupted, the links drop. A 2 s Guided lay reads
  visibly slower than Brutal's 1 s and Ghostly's quarter second, which
  has all six links in the air at once. The lay is drawn at the caster
  and ends with the cast: nothing needs `casterBounds`.
- **The cuff is the seat.** Two iron links, 3.4 by 2.2 units, shut
  around the weapon hand on the land. Ghostly, a one-use spell, has one.
  The cuff is the worn look's anchor at every zoom: a body with a cuff
  at the hand wears a weapon spell, whatever else it wears.
- **The band is the claim.** Ash settles along the blade from the hand
  to the tip, 17 units, and its shape tells the six apart before the tag
  can: Brutal's heavy and ash-dark, Ghostly's a pale dusting, Guided's
  reaching 9 units past the tip as a narrowing point, Sundering's split
  at the middle with flakes shedding from the gap, Vital's gathered
  thick at the near half, Quickening's wound round the blade in six
  alternating flakes. The weapon under it is the renderer's, posed as
  `weapon-pose.ts` poses it; the kit never redraws it.
- **The tag names it.** A 5 unit iron glyph hangs 7 units out from the
  cuff, board A's chest mark moved to the hand: the weight (Brutal), the
  hollow (Ghostly), the point (Guided), the cleft (Sundering), the full
  ring (Vital, whole where board A's Disenchantment ring is torn), the
  wheel (Quickening). Hover brightens it as board A's marks do. The tags
  on the other seats: the shackle (Binding Chains, at the chest), the
  blunt (Dulled Weapon, at the hand), the shell (Armor of Unfeeling, at
  the chest), the lidded urn (Vorizun, at the hand), the crown (Signet,
  over the collar).
- **The shed.** Every worn look ends the same way: the cuff springs
  open, the links drop, the tag with them, and the band's ash drifts up
  off the blade over 0.5 s. Only a spent cuff lights: the one end on the
  board with the core on it is Ghostly's single ring springing open
  mid-strike, because that end is a payoff. Sundering's third hit springs
  the cuff mid-strike too, but unlit: a limit reached is not a payoff.
- **A hex pins to the ground.** Binding Chains stakes the foe's feet,
  board A's three-stake aura stance on a living, red-ringed body. Dulled
  Weapon drives one stake ahead and runs a chain up to the weapon hand,
  pinning the blade to the ground, which sheds ash for the hex's whole
  life. Binding Chains bites on a step: the chains snap taut and lit
  for the frame and ash bursts at the feet, on the pulse's own message. No cuff and no band on a foe: the seat (feet, or stake and
  chain) tells a hex from a weapon spell at any zoom, and iron and ash
  with no hue tell it from a Necromancer's violet smoke and a Mesmer's
  pink charms.
- **The shell sits on the shoulders.** Armor of Unfeeling is ash
  settled over the caster's own shoulders, two arcs of ash-dark under
  ash with the pale rim, no chain (there is no one to lay it to). It
  reads apart from a Monk enchantment, which is the ring and light from
  above, by sitting on the body; apart from a weapon spell by the seat.
  The renderer's enchantment ring goes on under it.
- **The held ashes.** Mighty Was Vorizun's urn is board A's at three
  quarters, lidded, held in the off hand on a two-link loop at the
  wrist, a thread of ash leaking from under the lid. Board A's urn
  stands open on the ground with its green mouth and is a spirit's
  stance; the held urn is a Ritualist's item and tells by lid, hand and
  size. It is the one worn look on the board with a silhouette outside
  the body's disc, and the item is why: GW1 shows the ashes in the
  hands. The caster's weapon stays in the weapon hand throughout.
- **The collar.** Signet of Ghostly Might shuts a collar round the
  creature's hem, lights the crown over it, and the ghost stands a sixth
  taller (1.15) for its 10 s: the one silhouette change on the board,
  allowed a creature, never a player. On a minion the collar sits round
  its base and the bone stands the same sixth taller.
- **No gold on the elites.** Weapon of Quickening and the Signet carry
  no elite mark, as board A's Wanderlust did not: gold is the nature
  spirit's. The elite is the status bar's and the skill icon's to say.
- **The palette** is board A's `SPIRIT` and nothing more: ash `#8a9088`
  (band, flakes), ash dark `#4c524d` (Brutal's band, the flake corner,
  the shell's under-arc), ash pale `#c9cfc4` (the rim on dark floors,
  Ghostly's dusting), iron `#222a24` (cuff, chain, stake, lid, tags),
  iron lit `#b4cfae` (edges, the braced rim), green `#76c96f` and core
  `#eaffe4`, the renderer's, the core only on a land or a spent cuff.
  Not in the kit: Dark's violet, Arcane's pink, the Monk's brass, team
  blue, red.

## The eleven

Rows 1 to 11, four beats each: the cast (the lay as far as it has run),
the land (the cuff shut, the band settled, the tag out), the worn or
the work, and the end or the other state. Numbers at rank 12.

| Row | Skill                           | Cost, cast, recharge | Wear  | The claim on the body                                                               | The work drawn                                                                                 | The end drawn                                                                                                     |
| --- | ------------------------------- | -------------------- | ----- | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| 1   | Brutal Weapon                   | 10, 1 s, 15 s        | 34 s  | two links, the heaviest and darkest band, the weight tag                            | none: the +13 is inside the weapon message's amount                                            | the other state: suppressed, band thinned to three flakes, cuff dim                                               |
| 2   | Ghostly Weapon                  | 3, 1/4 s, 1 s        | 17 s  | one link, the palest band, the hollow tag                                           | none on the swing                                                                              | spent: `status-expired` in the swing's message, the ring springs open lit                                         |
| 3   | Guided Weapon                   | 5, 2 s, 12 s         | 8.8 s | two links, the band 9 u past the tip, the point tag                                 | none: nothing says a block was beaten (cut)                                                    | expired, the plain shed                                                                                           |
| 4   | Sundering Weapon                | 5, 1 s, 10 s         | 8.8 s | two links, the band split at the middle and shedding, the cleft tag                 | each hit: its own skill message, the cleft lights at the victim's rim, ash bursts              | the third hit: `status-expired` in the swing, the cuff springs open unlit                                         |
| 5   | Vital Weapon                    | 5, 1 s, 2 s          | 25 s  | two links, the band thick at the near half with the dark core line, the full ring   | none: the bar is the renderer's, the 148 never written                                         | expired, the plain shed                                                                                           |
| 6   | Weapon of Quickening (elite)    | 5, 1 s, 5 s          | 21 s  | two links, the band wound round the blade, the wheel tag                            | none: the cooldown sweep is the renderer's                                                     | expired, the plain shed                                                                                           |
| 7   | Binding Chains                  | 10, 1 s, 15 s        | 3 s   | three stakes round the feet, chains to the hem, the shackle tag                     | each step: the pulse's own skill message, the chains snap taut and lit, ash bursts at the feet | expired or removed: chains slack, stakes fade, tag crumbles                                                       |
| 8   | Dulled Weapon                   | 15, 1 s, 20 s        | 17 s  | a stake ahead, a chain up to the hand, the blade pinned and shedding, the blunt tag | none: the 17 and the lost crit are inside the amount and the crit flag (cut)                   | expired or removed: the chain crumbles from the hand down                                                         |
| 9   | Armor of Unfeeling              | 10, 1 s, 20 s        | 30 s  | the shell over the shoulders, the shell tag                                         | none: the 10 is never shown                                                                    | the other state: braced, the crust thick and iron-lit while casting a binding ritual                              |
| 10  | Mighty Was Vorizun              | 5, 2 s, 30 s         | 51 s  | the held urn, lidded, on the wrist loop, the lidded-urn tag                         | none: the armour and the Energy ceiling are the renderer's                                     | the drop: the urn tips off the hand and empties on the way down                                                   |
| 11  | Signet of Ghostly Might (elite) | 0, 1 s, 5 s          | 10 s  | the collar at the hem, the crown, the creature a sixth taller                       | none: the +29 is inside the creature's weapon message                                          | consumed: `status-expired` and `creature-destroyed` together, the collar springs open under board A's killed wind |

The six weapon spells are the same spell with six bands and six tags; a
player who learns that the band's shape is the skill learns the family
once. Sundering is the one weapon spell with a real swing event, so it
is the one with a work beat.

## Reads apart

Row 13. The six at 1 px per unit, the shipped body size: the band
separates them before the tag can, and the 5 unit tags separate them on
hover. The two Spirit hexes stand beside a Dark and an Arcane hex:
three stakes round the feet, or one stake ahead with the blade chained
down, against violet smoke pooling at the feet and pink charms at the
head. Spirit has no hue and nothing above the head but the renderer's
arc, and its iron goes to the ground; chains against Dulled's one
stake, feet against blade, tell the two Spirit hexes apart. The four
seats: a weapon spell at the hand (cuff, band, tag), a Monk enchantment
as the renderer's brass ring and light from above, Armor of Unfeeling
as ash on the shoulders, a stance as the renderer's pale ring at the
feet and Steel's footwork. The two urns: held, lidded, lifted, looped
to the wrist and leaking a thread; or standing open on the ground,
green-mouthed, Restoration's. The collar: a creature under the signet
wears two links at the hem and the crown at the chest and stands a
sixth taller, against the bare shooter of board A.

## The stack

Row 14, first panel. `weapon-spell` is an exclusive category
(`status.ts` `EXCLUSIVE_CATEGORIES`): a second weapon spell on a body
lands by `removeByCategory` first, and `apply()` drops that result, so
the frame shows one `status-applied` `vital-weapon` and no
`status-removed`: `brutal-weapon` simply leaves the snapshot, and its
`onBody` end plays as the plain shed, `spentBy` and `endedBySwing`
unset. Brutal's cuff sheds as Vital's settles on the same hand; the hand
never wears two. `item` is exclusive the same way: a second "Was" drops the
first. The layers (second panel): an ally wearing Guided Weapon, a Monk
enchantment and the enemy's Binding Chains. Each sits at its own seat,
hand, ring, feet, and none redraws the body: the cuff rides the hand,
the ring is the renderer's, the stakes are round the feet, the hex arc
is up. Nothing joins them. Signet of Ghostly Might on a spirit that
already stands on board A's stance adds the collar and the height and
changes nothing of the stance.

## Floors

Row 12 puts the kit (two worn weapon spells, a staked foe, a pinned
blade, the held urn, the shell, a lay in progress) on the palest and the
darkest shipped floors.

- Heavenly ground `#e8dfc8`: the ash is darker than the floor and the
  band reads as dust on steel; the iron cuff and stakes are the family's
  best mark on pale stone. The held urn's lid reads by its lit edge.
- Wet sand `#878472`: the risk. The band shares the sand's value, so the
  ash-dark core line under Brutal's band and the iron cuff carry it, and
  the tag sits on the body's disc, not on the sand. Dulled's falling
  flakes rely on their dark corner.
- Training Ground grass `#353926`: every flake takes the pale rim
  (issue 5289), the band's pale stroke included. The cuff reads by its
  lit edge, the chain of the lay by its lit links, the staked foe's
  three stakes by their lit face, as on board A.
- The hall `#3a3834`: rimmed ash against near-black reads from across
  the arena; the band is a bright dusting on the blade. The held urn
  nearly goes, as the ground urn did on board A: its lit lid edge and
  the pale thread of ash carry it. Nothing on the board needs a new
  tone for a dark floor.

## Reduced motion

Row 14, third and fourth panels.

- The land is a still: the cast releases to the taut chain and the cuff
  shut with the tag lit for one frame; no gathering ash, no core flash
  disc. The band is simply on the blade.
- The wind-up and the strike of a swing are the renderer's, already
  stilled under reduced motion; the kit adds nothing to them.
- The end is the worn art at half alpha for the shed's 0.5 s, then gone:
  no springing links, no drifting ash. The held urn fades in the hand
  the same way, never tipping. Binding Chains and Dulled Weapon fade
  stakes and chains at half alpha; no crumble. The bite is the lit
  chains for one frame, no burst.
- Quickening's wound band never turns and Vorizun's thread never moves
  under reduced motion; Armor of Unfeeling's loose flake does not fall.

## For the renderer

Checked against `origin/main` game-core, `packages/game-session/src/
wire.ts`, `apps/web/src/render/combat-feedback.ts` and
`skill-signatures.ts` (hooks `cast`, `projectile`, `impact`, `onBody`).
Every payoff look keys on a frame field; nothing keys on time, and the
study adds no wire field.

- **The lay.** The `cast` hook (`CastArt`, `CastFrame`) on each of the
  eleven skill ids in `RITUALIST_SIGNATURES`, which holds only board A's
  today (#5511, #5512). The chain is laid from the hand toward the
  target over the cast, released snaps it, stopped drops the links. The
  weapon spells and the Signet lay toward the chosen ally or creature,
  the hexes toward the foe's feet or hand, Armor of Unfeeling and
  Vorizun lay nothing (ash condenses onto the caster). All of it is
  drawn at the caster and ends with the cast: no `casterBounds`.
- **The land.** The `impact` hook on the cast's own skill message, which
  carries `status-applied` for the status on the bearer (or on each foe
  for the two splash hexes, so the stakes drive in round every one). The
  cuff shutting, the band settling, the tag's one lit frame, the shell
  closing, the urn forming whole, the collar shutting with the crown
  lit: all at the target of the event. Armor of Unfeeling's land is at
  the caster inside the cast's own message, so it needs no
  `casterBounds` either.
- **The worn looks** are `onBody` art on the bearer under its status
  id, a layer on the figure, never a recolour or a new silhouette (the
  Signet's sixth of height on a creature is the one exception, allowed
  a creature and not a player). The `OnBodyFrame` has `at`, `tall`,
  `radius`, `facing`, `moving`, `tip` (the weapon's tip, so the band
  runs hand to tip as the renderer poses the weapon) and `seed`. The
  renderer's status icons (`status-icons.ts`: weapon spell, the shield)
  stay; no status plate exists for an item today, and the study does
  not ask for one.
- **Brutal's suppressed state** keys on the frame's `worn`, every
  status id the body wears this frame: dim the cuff and thin the band
  while any id in it has the catalog category `enchantment`. That is a
  real snapshot field read through the catalog, web-only, and may be
  folded into an `enchanted` boolean beside `hexed`. The +13 itself is
  inside the weapon message's `amount` and is never drawn.
- **Ghostly's spent beat** keys on `endedBySwing`: the swing that uses
  it carries `status-expired` `ghostly-weapon` in its own `weapon`
  message (`weapon-attack.ts`, `spendUnblockableAttack`), hit or miss,
  blocked or not. Nothing on the wire says a block was beaten:
  `attack-blocked` is the blocked swing's event, a landed swing is a
  plain `weapon` message, and neither names the block that was not
  there. The "block beaten" flare, for Ghostly and for Guided, is
  **cut**.
- **Sundering's work** is the one weapon-spell swing with an event of
  its own: each hit logs a skill message with `skillId`
  `ritualist.sundering-weapon`, source the bearer, with `status-applied`
  `cracked-armor` on the victim (`#logFired`), so the `impact` hook
  fires on it at the victim. The third hit puts `status-expired`
  `sundering-weapon` in the swing's own `weapon` message (`countHit`),
  so `endedBySwing` is true and the cuff springs open mid-strike, unlit.
  The frame counts no hits, so the cuff is the same on the first hit and
  the second; no pips. The 10 % penetration is never shown.
- **Vital, Quickening, Dulled** have no work beat. The 148 is the bar's
  new ratio, the recharge is the cooldown sweep, the lost 17 and the
  lost crit are inside the foe's `amount` and `crit`; none is drawn, and
  nothing on the frame separates them.
- **Binding Chains' bite** has an event. `#pulseStatuses`
  (`simulation.ts`) logs each 1 s pulse through `#logFired` with
  `skillId` `ritualist.binding-chains`, source the hexer, and its
  `damage` event on the foe only under the sim's `target-moving` gate:
  a `cause: "skill"` message, not a degeneration. The `impact` hook
  fires on it at the foe: the chains snap taut and lit, ash bursts at
  the feet, the float is the renderer's. The move gate is the sim's, so
  nothing on the client reads `moving` or pairs a float with the hex.
  **Warning:** that hook fires on every pulse as well as on the cast,
  so the land (the stakes driving in) must key on `status-applied`
  `binding-chains` in the message, and the bite on a `damage` event
  without one, or the stakes replay every second on every moving foe.
  Binding Chains is the only pulsed status on this board (Sundering's
  rider is per hit, the Signet's end is one message), so no other row
  needs the same check.
- **Armor of Unfeeling's braced state** keys on the frame's `castType
=== "binding-ritual"` (`castSkillId` beside it), a real field: the
  crust thickens and its rim goes iron-lit while it holds, never core.
  The 10 is never shown; a hit taken while braced is the renderer's
  float as ever.
- **Vorizun's drop** keys on `status-expired` `mighty-was-vorizun` on
  the bearer, or on the status leaving the snapshot: `item` is
  exclusive (`EXCLUSIVE_CATEGORIES`: `weapon-spell`, `item`, among
  others), and a second item spell lands as one `status-applied` of the
  new status with no `status-removed` for the old (`landStatus` emits
  only the land, `apply()` drops `removeByCategory`'s result). Both are
  the plain `onBody` end, `spentBy` and `endedBySwing` unset; a hex
  removal's `status-removed` never reaches an item. Every end is a drop,
  and Vorizun does nothing on it.
- **The Signet's consumed end** keys on the pair the sim logs in one
  `degeneration` message at 10 s, source the signet's caster:
  `status-expired` `signet-of-ghostly-might` and `creature-destroyed` on
  the creature. The collar springs open as board A's killed wind (a
  binding spirit) or the minion's departure (`dark-risen.ts`) takes the
  body: layered on that departure, never replacing it. Everything is
  drawn at the creature; nothing is drawn back at the caster, so no
  `casterBounds` (#5403). The +29 is inside the creature's `weapon`
  message `amount` and is the renderer's float.
- **The stack and the splash.** The frame carries everything: a
  replacement is one `status-applied` and the old status gone from the
  next snapshot (its plain end), a splash hex is one `status-applied`
  per foe in the cast's message. Nothing is inferred
  from timing or from the wire's status cap (`MAX_WIRE_STATUSES`, 32,
  which a body never nears).
- **Sounds, intent, elite cinematics, mechanics and game code** are not
  this study's. No new wire field is asked for.

## Out of scope

Board A (the twelve binding rituals, #5478, shipped by #5511 and #5512),
whose kit this board imports as it is. The rest of the Ritualist, by the
plan's cut, which this study keeps and which board A's doc lists in
full: Restoration boards C (the spirits), D (the items, which take the
held urn as it is with their own lids and tags) and E (the heals);
Channeling boards F (the spirits, whose weapon spells take the cuff, the
band and the tag), G (the strikes) and H (the rest, the "Was" items
among them); Spawning Power boards I (the enchantments and Weapon of
Renewal, which takes the cuff) and J (the rest, Ritual Lord among them).
The study re-cuts nothing: eleven rows fit one sheet, and the three
families on it (the six weapon spells, the two hexes, the three odd
ones) read as one board. Elite cinematics, mechanics, sound, intent and
game code: the signature hooks, the `worn` read for Brutal and the
`castType` read for Armor of Unfeeling are the developer's, on their
own cards.
