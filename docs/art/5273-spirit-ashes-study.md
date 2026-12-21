# Restoration, the items, the pact and the leech: signature study (Ritualist slice, board D)

The fourth Ritualist slice of the signature visuals epic (#5273), board
D of the ten the Ritualist plan cuts: the ten item spells of Restoration
Magic and the attribute's two odd ones. Protective Was Kaolai, Generous
Was Tsungrai, Defiant Was Xinrae, Blind Was Mingson, Tranquil Was
Tanasen, Vengeful Was Khanhei, Pure Was Li Ming, Resilient Was Xiko,
Lively Was Naomei and Vocal Was Sogolon put a dead hero's ashes in the
Ritualist's off hand for a bonus and pay out where the ashes fall;
Death Pact Signet raises an ally and binds its death to the caster;
Spiritleech Aura teaches the caster's own spirits to steal. With boards
C (12) and E (8) these are the 32 Restoration Magic skills in the
catalog. The board is the first to draw a **held item**, so beside
extending boards A, B and C it sets the held-ashes language (one urn in
the off hand, told by lid and tag, never by hue; the drop at the hand,
the ash where the message says) that Channeling board H's and Spawning
board J's "Was" items reuse.

Board D on one sheet: `scripts/assets/5273-spirit-ashes-study.mjs`
draws `5273-spirit-ashes-study.png` (1076 by 6678, 2.84 MiB) with the
kit in `scripts/assets/spirit-ash-vocab.mjs`, which imports board C's
`spirit-mend-vocab.mjs` (and through it board B's
`spirit-weapon-vocab.mjs` and board A's `spirit-study-vocab.mjs`: the
`SPIRIT` palette, `flake`, `ashDrift`, `ashGather`, `ashPile`, `chain`,
the urn, the stances, the tag grammar, `heldUrn`, `mend`, `stealBack`,
`cleanse`) and adds on top: `ITEMS` and `CROWN`, `seatOf`, `lid` (the
ten lids), `ashTag` (the ten tags), `heldAshes`, `castAshes`, `ashOut`,
the five payouts `settle`, `take`, `bite`, `dusting` and `condense`,
`pactMark`, `pactRaise`, `leechHook` and `leechTake`. The one change to
an earlier kit is additive: board B's `heldUrn` takes `lidded`,
`tagged` and `crown` options and clamps its seat under the bar line
(§ Reads apart, the r+8 check). Nothing recolours board A, B or C. Rows
0 to 12 are the family and the twelve skills at 1.4 px per unit, four
beats each; rows 13 to 16 are the floors, two reads-apart rows with
the stack, and the reduced-motion stills. Numbers are the catalog's at
rank 12 (`packages/game-core/src/skills/catalog/ritualist.ts`,
`statuses/ritualist.ts`), checked on `origin/main`.

![Spirit ashes study](5273-spirit-ashes-study.png)

## Family language

Board A: Spirit is binding, a dead thing condensed out of the air and
pinned to the ground by iron. Board B: its power laid on a living body
by a chain to the hand, and one item, Vorizun's urn, carried in the off
hand. Board C: the dead thing mends, and the mend climbs. Board D adds
one idea: **the ashes are carried, and they go where they are spent.**

- **The seat** is board B's: Vorizun's urn (board A's at three
  quarters) in the off hand at hip height on a two-link wrist loop, a
  thread of ash under the lid. Board D swaps only the plain lid and the
  Vorizun tag for the item's own. The lid's crown is the silhouette
  read, 2 to 4.25 urn units over the lid centre (measured off the lids
  as drawn, `CROWNS`; the knot's the tallest), iron on ash; the tag
  sits on the body side of the urn, 7 u in from the seat, inside the
  disc at any zoom, as a cuff's does. One urn, one hue: the ten are
  told apart by lid and tag, never by colour, and the elites wear no
  gold (Spirit has none).
- **The ten lids and tags.** The dome (Kaolai, a shell over the
  party), the cup (Tsungrai, open to give), the spikes (Xinrae,
  defiant), the shut eye (Mingson, a brim pulled down with a dark slit),
  the slab (Tanasen, nothing gets in), the barb (Khanhei, bites back),
  the sieve (Li Ming, strains), the knot (Xiko, holds), the hinge
  (Naomei, propped open a crack with the mouth's green in the gap: the
  one lid not shut, because something is meant to get out), the bell
  (Sogolon, a mouth). The tags on the rim are their small glyphs: dome,
  cup, spikes, lashes, legs, hook, holed ring, loop, lifted bar, bell.
  `lit` spends the core on the lid rim and the tag the beat the item
  paid out, and only then: on the drop it needs the end to say so (a
  `paid` field on the item's end, § For the renderer), while held it
  keys on the item's own hit or worn state.
- **The cast** (`castAshes`): ash gathers from round the off hand into
  the seat and the urn condenses there, the lid shutting last. The
  status land is the settle on the body, not a payout.
- **The drop** (`heldUrn` with `tip`, `ashOut`): every end of a held
  item is board B's drop. The urn tips off the hand as the status leaves,
  the lid slides, the tag falls, and the emptied ash runs out low along
  the floor in a grey fan. That is the holder's `onBody` end and it
  looks the same whether the ashes ran out, were dropped for another
  item or a weapon swap, or were spent. The tag and the lid rim light
  only when the drop paid, and the end has to carry that itself: a
  `paid` field on the item's end, the slice's to add (§ For the
  renderer). Without it the end plays unlit.
- **The payouts, at the body the message hit.** The settle (a heal:
  ash condenses in at the feet, a pile forms and one short core stub
  stands to the knee, the glow at the hem; no thread, since whoever
  dropped it may be across the map). The take (a steal: ash lifts off
  the hurt body's hem and scatters low, the ground under it darkens; no
  run). The bite (Khanhei, per hit: the barb flashes lit over the hand
  that struck, three flakes off it). The dusting (Mingson: board A's ash
  blind across the eyes, with the pile at the feet that says an urn
  emptied on it). The condense (Lively: ash gathers in on the spot and
  the dead body stands up out of it, board A's arrival drawn on a
  player, a pile left). Two looks from two real sources, the urn at the
  holder and the ash at the hit, never joined by a thread.
- **The pact** (`pactRaise`, `pactMark`): the ally is pulled up by a
  chain run taut from the ground beside it to its chest, iron first,
  and the link locks shut at the chest as it stands: a closed iron ring
  on the tag's ash disc with two links to the belt, the one Spirit mark
  with iron on a player. Both ends are the ally's; the Ritualist wears
  nothing. Its end is the link parting, the links dropping.
- **The leech** (`leechHook`, `leechTake`): a 3 u iron barb at a
  spirit's shot hand, a layer on board A's ghost, lit green the shot it
  stole; the steal is board C's run from the foe to the spirit, the
  hook lit at its end. The shot itself stays board A's shard.
- **Scale.** Bodies 14 u. The urn seat 6 u over the off hand, the
  crowns 2 to 4.25 urn units, measured (an urn unit is 0.975 u), the
  tags 5 u, 7 u
  in from the seat. The settle's stub 8 u, the take's ring 18 u, the
  pact's link 5 u on a chain to 8 u, the hook 3 u, the drop's run 10 to
  16 u. Nothing over a body reaches r+8.
- **Colour.** The `SPIRIT` palette as shipped: ash `#8c9398` on
  flakes, piles, runs and tag discs; ash dark on the take's ring and
  the shut eye's slit; ash pale on the dark-floor rim and the sieve's
  holes; iron and lit iron on lids, tags, link and hook; green and the
  core, the renderer's, spent on the settle's stub and glow, a lit tag,
  lid rim or hook, and the hinge's gap. Not in the kit: Holy's light,
  Dark's smoke.

## The twelve

Numbers at rank 12; durations are the status's. Every item is type
`item-spell`, target `self`, category `item`.

| Row | Skill                        | Cost, cast, recharge | Held  | The lid, the held look                                                        | The drop pays                                                                              |
| --- | ---------------------------- | -------------------- | ----- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| 1   | Protective Was Kaolai        | 10, 1 s, 20 s        | 51 s  | the dome; +20 armour is the snapshot's, never shown                           | a heal of 80 on the holder, then the settle at every hurt party member, any range; lit tag |
| 2   | Generous Was Tsungrai        | 5, 1 s, 15 s         | 51 s  | the cup; the sacrifice is `casterPaid`, the +122 is the bar's                 | the settle at the holder, the only hit (so the one payout that needs no `casterBounds`)    |
| 3   | Defiant Was Xinrae (elite)   | 5, 1 s, 20 s         | 51 s  | the spikes; the 20% cap is inside the foe's `amount`, cut                     | the take at each foe nearby, the settle at the holder when it healed; no ring              |
| 4   | Blind Was Mingson            | 5, 1 s, 20 s         | 51 s  | the shut eye, the widest lid; nothing while held                              | the dusting at each foe nearby; no ring                                                    |
| 5   | Tranquil Was Tanasen (elite) | 5, 1 s, 15 s         | 17 s  | the slab; +22 armour and the uninterruptible cast have no look                | nothing: the plain drop, unlit                                                             |
| 6   | Vengeful Was Khanhei (elite) | 5, 0.75 s, 15 s      | 9.8 s | the barb; the bite at the attacker per hit that lands, the tag lit that frame | nothing: the plain drop, unlit                                                             |
| 7   | Pure Was Li Ming             | 5, 1 s, 20 s         | 17 s  | the sieve; faster expiry has no event, cut                                    | board C's cleanse at the holder and each ally in earshot, `removalHits`                    |
| 8   | Resilient Was Xiko           | 5, 1 s, 10 s         | 17 s  | the knot; lit while the holder wears a hex or a condition (board C's active)  | board C's cleanse at the holder, `removalHits`; payout and end on one body                 |
| 9   | Lively Was Naomei            | 15, 6 s, 20 s        | 45 s  | the hinge, propped open; nothing while held                                   | the condense at each dead party member in the area, the holder included on a death         |
| 10  | Vocal Was Sogolon            | 10, 1 s, 30 s        | 60 s  | the bell; the longer shout has no field, cut                                  | nothing: the plain drop, unlit                                                             |

The odd two, neither an item:

| Row | Skill             | Cost, cast, recharge | Worn          | The look                                                                                                         | End                                                     |
| --- | ----------------- | -------------------- | ------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| 11  | Death Pact Signet | signet, 4 s, 12 s    | 120 s         | the raise on a taut chain, the link locked at the raised ally's chest; the Ritualist wears nothing               | the link parts; the ally's death takes it with the body |
| 12  | Spiritleech Aura  | 5, 0.25 s, 20 s      | 17 s, spirits | the hook on each own spirit's shot hand in earshot, lit the shot it stole; board C's run foe to spirit per steal | the hook fades; a spirit's crumble takes it with it     |

Row by row:

- **Protective Was Kaolai** (row 1): the cast, the held dome with its
  tag and thread, the drop with the tag lit, and the payout: the drop
  message carries first a `heal` of 80 on the holder
  (`statuses/ritualist.ts:340`), then a `heal` per hurt party member at
  any range (the splash radius is infinite), each a hit, and the settle
  plays at each, the holder's feet included when it was hurt. No thread
  from the holder. Dropped with nobody hurt, `fire` returns no events,
  no message, the urn tips unlit.
- **Generous Was Tsungrai** (row 2): the cast's sacrifice is a
  `sacrifice` event on the caster (the renderer's red float and the
  bar's dip); the kit adds nothing for it, the cup says the price. Held,
  the cup is the hollow one beside the dome. On the drop,
  `#loseRaisedMaxima` shortens the bar first, then one `heal` on the
  holder when hurt: the settle at the holder's feet. A payout on the
  body that dropped, as Kaolai's bearer heal and Xinrae's and Khanhei's
  when hurt; the only item whose payout is the holder alone. At full
  Health even then, no message, unlit.
- **Defiant Was Xinrae** (row 3): the spikes, the elite's, with no
  gold. The drop's `life-stolen` per foe nearby and `heal` on the holder
  when hurt: the take at each foe, the settle at the holder when it
  healed, one take per foe the same size for any amount. No ring (the
  message has no `area`) and no thread foe to holder. Union can cut a
  steal to nothing: then no take there.
- **Blind Was Mingson** (row 4): the shut eye, a brim wider than the
  urn with a dark slit, the one flat lid where the others rise. The drop
  is a `status-applied` `blind` per foe nearby, each a hit: the dusting,
  board A's ash blind across the eyes with the pile at the feet. The
  condition icon and the 7 s are the renderer's.
- **Tranquil Was Tanasen** (row 5): the slab, a thick block with lugs.
  Held 17 s, nothing is drawn and nothing happens on the drop. A refused
  interrupt is `interrupt-missed` on the holder (also sent for a wasted
  interrupt); a shrug would need a new web-only beat reading it while
  `tranquil-was-tanasen` is worn and `castProgress` is set, the
  developer's. Recommend cut: the cast bar running on says it.
- **Vengeful Was Khanhei** (row 6): the barb, a hook rising off the lid
  and curling back; the shortest hold and the one that wants a foe
  swinging. Each attack that hits the holder fires a skill message
  (`skillId` the item, `sourceId` the holder) with `life-stolen` on the
  attacker and `heal` on the holder when hurt: the bite at the
  attacker's weapon hand, the tag lit for the frame, the settle at the
  holder only when it healed. A melee pack fires it per hit. Nothing on
  the drop.
- **Pure Was Li Ming** (row 7): the sieve, a low cone with three holes.
  The drop is a `status-removed` per condition on the holder and each
  ally in earshot; a removal is no hit unless the art sets
  `removalHits` true, so the slice sets it. Board C's cleanse at each
  hit, as it is; no pile, the cleanse is already a flake gesture.
- **Resilient Was Xiko** (row 8): the knot, a loop standing off the lid
  with two tails to the rim. Board C's Resilient Weapon precedent kept:
  the tag and lid rim lit while any id in the holder's `worn` is a
  `condition` or a `hex` by catalog category, unlit when clean; the pips
  say how much. The drop is the `status-removed` on the holder only,
  `removalHits` as Li Ming's: the cleanse at the holder as the urn
  tips, two looks from two sources in one frame.
- **Lively Was Naomei** (row 9): the 6 s cast is the same gather drawn
  slow; nothing is drawn at the dead until the drop. The hinge is the
  one lid propped open. The drop is a `resurrected` per dead party
  member in the area, each a `raised` hit: the condense at each. A
  death drop raises the holder too; the dead body plays no urn end
  (`drawActor` forgets a dead body's ends), only the condense.
- **Vocal Was Sogolon** (row 10): the bell, a flared mouth standing off
  the lid. The longer shout has no field: cut. Its last panel sets it
  beside Vorizun's plain lid and small body tag: the items keep
  Vorizun's seat and size and tell by the crown and by the rim tag.
- **Death Pact Signet** (row 11): the cast gathers ash in on the
  Ritualist as board A's bind starts, nothing at the corpse. The cast
  message carries `resurrected` on the ally and `status-applied`
  `death-pact-signet`: the pact's raise, the link locking at the chest.
  Worn 120 s on the ally; the Ritualist wears nothing. The ends: the
  ally dies and the mark goes with the body, the sim kills the Ritualist
  in a skill message naming only the Ritualist, and the renderer's death
  fall plays; or 120 s pass and the link parts.
- **Spiritleech Aura** (row 12): the cast is a short gather at the
  caster and a `status-applied` per spirit in earshot, each a marked
  hit: the hook lands lit on each shot hand. Worn 17 s on each spirit;
  on an aura spirit (Shelter in the panel) it sits the same and never
  lights. Each hit of a marked shooter fires a skill message with the
  **spirit** as `sourceId`: board C's run from the foe to the spirit,
  the hook lit. With no spirit in earshot the message has only
  `skill-used` on the caster and the art draws nothing.

## Reads apart

- **The ten urns from each other and from Vorizun's** (row 14, panel
  0, at 1 px per unit): at game zoom the eleven are one urn in one
  hand, and the item read comes first, which item second. The tag on
  the rim carries it at this zoom, as a cuff's does; the crowns that
  rise (spikes, bell, cone, loop, barb) tell second, the brim and the
  slab tell by width. Vorizun's is the one with a flat lid and the
  small tag on the body.
- **The r+8 check** (row 14, panel 1, the eleven facing up-right): the
  measured finding of the board. Board B's seat, hip height over the
  off hand, puts the lid centre 1.3 u under the bar line when the body
  faces right and above it at the up-right diagonal, so no crown fits
  there as the seat stands: the barb would cross the line by 2 u facing
  right and by 6.8 u at the diagonal, and Vorizun's own knob by 0.8 u
  and 5.5 u. The script measures both. So the seat is clamped, in
  `heldUrn` itself: when the facing lifts the hand, the urn slides down
  its loop until the lid's top sits at r+7.5 (clear of the bar at r+8
  as the weapon mark is), and the clamp uses one height for all ten
  (`CROWN`, the tallest of `CROWNS`, each measured off its lid as drawn
  with its stroke: the knot's 4.25, the bell's 4.05, the barb's 3.9),
  so the seat never shifts between items. The clamp acts facing right,
  up and up-right, where unclamped the knot would cross the bar by 2.85,
  3.6 and 7.62 u; clamped, the worst margin is 0.5 u at those three.
  The script computes every crown against the bar at eight facings and
  fails on a crossing; the panel's ticks and numbers are that check.
  The tag never leaves the disc. Board B and the steel wild board are
  re-rendered with the clamp in this change.
- **Three heals, three directions** (row 14, panel 2): the settle (an
  urn's) piles at the feet with one core stub to the knee and no
  thread; the mend (a spirit's, board C) runs a thread along the ground
  from the spirit and climbs feet to chest with two risers; a Monk's
  falls as light from above. Only the urn's ash arrives from nowhere,
  because whoever dropped it may be across the map.
- **Five steals** (row 14, panel 3): the take (ash off the hem, ground
  darkened, no run); the bite (the barb lit on the hand that struck,
  three flakes off it); the leech (board C's run foe to spirit, the
  hook lit); board C's steal back (the same run to a bearer, the cuff
  tag lit); a Necromancer's (violet, through the air, to the caster).
  Every Spirit steal is grey on the ground; where it goes and what
  lights tells them apart.
- **Four raises** (row 15, panel 0): Lively's condense (ash gathers in
  on the spot, the body stands out of it, a pile left); the pact's (a
  chain out of the ground beside the ally, taut to the chest, the link
  locking); Restoration's (board A: the spirit's urn tips and ash runs
  along the ground to the body); a Monk's (light from above, #5383).
  Each keys on its own `resurrected` hit; the body fading in is the
  renderer's.
- **Three Spirit blinds, one band** (row 15, panel 1): board A's ash
  blind is the shipped look for `status-applied` `blind` from a
  Ritualist and is kept for all three. The source in the same frame
  tells them: Mingson's comes with the pile at the feet and no spirit,
  Shadowsong's with the shard from a lit shooter, Weapon of Shadow's
  with the lit veil on the bearer.
- **The held urn from everything else worn:** a weapon spell is a band
  at the weapon hand, a Monk enchantment sits above or on the body's
  disc, a flag or relic is carried in both hands over the head. The urn
  is the one worn look with a silhouette outside the disc, at the off
  hand, and by board B's rule the item is why.

## The stack

- **One hand holds one urn** (row 15, panel 2): `item` is in
  `EXCLUSIVE_CATEGORIES` (`skills/status.ts:97-104`); casting a second
  item spell runs `#dropAshes` **before** the new one lands
  (`simulation.ts:6242-6247`), so Kaolai's urn tips and its drop message
  pays the settle, then Tsungrai's urn condenses in the same hand, in
  the same cast resolution: the renderer sees the first's end and the
  second's start on one tick, so the tip and the new gather overlap. A
  weapon swap, the Drop button, a shadow step and taking a flag or relic
  drop it the same way, all through `#dropAshes`.
- **An urn and a weapon spell** (row 15, panel 3): the urn in the off
  hand, the band at the weapon hand, the tag on the rim between them.
  One body, no collision.
- **A raised ally under the pact and a Protection enchantment** (row
  15, panel 3): the renderer's ring round the feet, the link at the
  chest, the enchantment's art above. The pact is a `skill-effect`: it
  stacks with everything and no hex removal sheds it.
- **A spirit under the leech and its own stance:** the hook is a layer
  on board A's ghost, at the shot hand, clear of the stake, the chain
  and board C's chest marks.

## Floors

Row 13, the kit on the palest and the darkest shipped floors, rimmed
ash on the dark two (#5289):

- **Heavenly ground `#e8dfc8`:** the ash is darker than the floor; the
  drop's run and the settle's pile read as grey on pale stone, and the
  take's dark ring is the board's strongest mark here. Every crown
  reads, iron on pale. The core stub is the one light thing on the body.
- **Wet sand `#878472`:** the risk, as on every Spirit board. The
  flakes share the sand's value, so the drop's run is carried by its
  count and the settle by the core stub and the green glow, the take by
  its dark ring. The lids and tags hold by their iron, the hook by its
  lit tip.
- **Training Ground grass `#353926`:** every flake takes the pale rim,
  the drop's run and the gather included, and the settle's pile reads
  as a bright ring at the feet. Iron nearly goes, as board A's urn
  does: the lids read by the lit rim and the crown's edge, the tags by
  the ash disc, the pact's link by its lit inner line.
- **The hall `#3a3834`:** rimmed ash against near-black reads from
  across the arena. The take's dark ring is lost and the lifted flakes
  carry it; the drop's run is the brightest thing on the floor. Lit
  tags (a paying drop, the active knot, the bite) are the board's
  clearest beats here.

## Reduced motion

Row 16: every beat is its last frame; nothing drifts, tips, runs or
falls.

- **Held:** the urn, lid and tag drawn once, the thread as two still
  flakes, as board B's. The active knot still lights and unlights with
  the `worn` read: a state, not a motion.
- **The drop:** no tip animation. The fallen urn on the ground beside
  the hand with its lid off and the pile under it, for the end's frame,
  then gone. The tag is not drawn falling; it is gone with the lid.
- **The payouts:** the settle as its settled frame (the pile, the
  standing stub, the glow), the take as its last (the dark ring, the
  flakes lifted and still), the bite as the lit barb for one frame, the
  dusting as the band and the pile. No ash moves.
- **The raises and the marks:** the body standing on its pile at once,
  no gather (the renderer's fade-in stays, as for every raise). The
  pact's chain is not drawn running: the link appears shut at the
  chest. The leech's hook sits lit for its frame, the run under it
  drawn as its settled trail.

## For the renderer

Checked against `origin/main` game-core, `packages/game-session/src/
wire.ts`, `apps/web/src/render/combat-feedback.ts` and
`skill-signatures.ts` (hooks `cast`, `projectile`, `impact`, `onBody`).
Every payoff look keys on a frame field; nothing keys on time or on an
amount, and the study adds no wire field.

- **The held urn is `onBody` art** on the ten item statuses, a layer on
  the body, never a recolour or a new silhouette: board B's `heldUrn`
  with the item's lid and tag (`lidded` and `tagged` false, `crown` the
  kit's measured `CROWN`, 4.25). The seat is clamped under r+7.5 in the
  kit itself (§ Reads apart): the web vocab's `heldUrn` must carry the
  same clamp when #5556 builds it, so Vorizun's seat and the ten items'
  are one function. The weapon stays in
  the weapon hand; the status icons, pips, bars and floats stay.
- **The cast** is the `cast` hook on the item's cast message:
  `castAshes` at the caster. The status land (`skill-used` on the
  caster, `onCaster` true) is the settle of the urn in the hand, not a
  payout.
- **The impact hook fires twice per item**, on the cast message and on
  the drop message, both with the item's `skillId`
  (`signatureStrikeOf`, `combat-feedback.ts:311-503`). The cast message
  has `skill-used` on the caster, a drop message never does: the item's
  `impact` art draws nothing when `onCaster` is true and plays its
  payout only at the hits of a drop message. Every drop that changed
  nothing sends no message (`fire` returns `[]`), so the payout plays
  only when it really happened. The `ownStatusesOf` walk
  (`skill-signatures.ts:781-812`) finds all twelve statuses: no
  aura-walk gap on this board.
- **The drop is the plain `onBody` end**, as the status leaves the
  snapshot: `#dropAshes` (`simulation.ts:3896-3913`) takes it off with
  no `status-expired` (`dropItem`, `skills/status.ts:4305-4314`), a
  run-out is a `status-expired` in the bearer's degeneration message,
  and either way `spentBy` and `endedBySwing` stay unset. On the
  holder's death it plays nothing (`arena-scene.ts:5911-5913`). The lit
  tag and rim on a paying drop need data the end does not carry today:
  `OnBodyEnd` has no field for it, and pairing the end with the drop
  message by frame is a timing join the board does not ask for. The
  slice adds a `paid` flag to the item's end (`#dropAshes` knows whether
  `fire` returned events) and the end art plays `lit` from it. Until
  that field exists the end plays unlit and only the payout says it
  paid.
- **The payouts, by hit kind:** `heal` on a body (Kaolai, Tsungrai,
  Xinrae's holder, Khanhei's holder) is the settle; `life-stolen` on a
  foe (Xinrae) the take; `life-stolen` from a Khanhei message the bite
  at the attacker, with the item's `skillId` and the holder as
  `sourceId` (`triggers.ts:447-448`); `status-applied` `blind` (Mingson)
  the dusting; `status-removed` (Li Ming, Xiko) board C's cleanse, which
  needs `removalHits: true` on the impact art
  (`combat-feedback.ts:450-458`, `skill-signatures.ts:490`), a
  real-field flag the slice sets; `resurrected` (Lively) the condense at
  each `raised` hit. No ring for Xinrae's and Mingson's nearby range and
  none for Li Ming's earshot: `area` is undefined on every drop message
  (none of the ten sets `logsArea`), so a ring would be invented. Cut.
- **No thread to the holder.** Kaolai's healed can be across the map;
  Xinrae's and Khanhei's holder is a hit only when it healed, and at
  full Health anything drawn there needs `casterBounds` (#5403). The
  study draws nothing at the holder beyond the urn's end in every case,
  so no item art needs `casterBounds`. The one `casterBounds` need on
  the board is the leech's run, whose source is a spirit (below).
- **Resilient Was Xiko's active state:** keep, as board C's Resilient
  Weapon: the tag and rim lit while any id in the holder's `worn` is a
  `condition` or a `hex` by catalog category, a real frame read.
- **Cut, with no event behind them:** Kaolai's and Tranquil's armour,
  Generous' maximum (the bar's), Defiant's cap and the leech's -17
  (inside the `amount`), Pure's faster expiry, Xiko's pips (the
  renderer's), Vocal's longer shouts, Tranquil's refused interrupt (a
  web-only beat from `interrupt-missed` plus `worn` and `castProgress`
  would be the developer's; recommend cut).
- **Death Pact Signet:** the `cast` hook on the signet's message at the
  Ritualist; `resurrected` on the ally (a `raised` hit) and
  `status-applied` `death-pact-signet` (a marked hit) in the same
  message, the pact's raise and the lock at the ally. Worn: `onBody` on
  the ally, `pactMark`. The pact's `casterId` is on `WireStatus`
  (`p2p.ts:775`, `wire.ts:186`) but not on `OnBodyFrame`: a bond thread
  to the Ritualist is web-only plumbing, the developer's, and the study
  recommends cut; the mark on the ally is the pact. The pact's payoff,
  the Ritualist falling, is a skill message whose `sourceId` and `death`
  target are both the Ritualist (`simulation.ts:10853-10876`) with no
  hit: the renderer's death fall plays, a web-only "died" hit in
  `signatureStrikeOf` would be the developer's, and a time join to the
  ally's death message is banned. The ally's death ends the mark with
  no end beat.
- **Spiritleech Aura:** the `cast` hook at the caster, short. The cast
  message's `status-applied` per spirit are marked hits: the hook lands
  lit at each. With no spirit in earshot the message has only
  `skill-used` on the caster, `onCaster` true, and `playsAtCaster`
  (`combat-feedback.ts:214-222`) would play the impact art at the
  caster: the art draws nothing without a marked hit. Worn: `onBody` on
  each spirit, `leechHook` at the shot hand; a spirit is an actor and
  the slice confirms the spirit body path draws `onBody` art. The
  steal: a skill message with the spirit as `sourceId` and the aura's
  `skillId` (`weapon-attack.ts:1003-1050`), `life-stolen` on the foe:
  board C's run from the foe to the spirit, drawn from the source, so it
  needs `casterBounds` resolving a creature as the frame's caster when
  the spirit was at full Health. The earshot ring is not on the wire:
  cut. The hook fades on the plain end; a spirit's crumble takes it.
- **Where the odd two live:** the study keeps Death Pact Signet and
  Spiritleech Aura on this board. Both are Restoration's and both draw
  on this board's iron (the link, the hook) rather than on board C's
  mend or board E's heals; neither would read better elsewhere.

## Slices

The board cuts in two by what the developer touches:

- **D1, the paying drops** (Kaolai, Tsungrai, Xinrae, Mingson, Li
  Ming, Xiko, Lively: 7): the seven lids and tags on `heldUrn` with the
  clamped seat, the cast, the drop end, the settle, the take, the
  dusting, the cleanse with `removalHits`, the condense, Xiko's active
  state, and the `paid` flag on the item's end that lights the tag.
  Lane: the item `onBody` and `impact` arts, after #5556
  (`heldUrn` in the web vocab) and board C's slices (`mend` in #5570,
  `cleanse` and `stealBack` in #5571).
- **D2, the held ones and the odd two** (Tanasen, Khanhei, Sogolon,
  Death Pact Signet, Spiritleech Aura: 5): three lids and tags, the
  bite on Khanhei's per-hit message, the pact's raise and mark, the
  leech's hook and run with `casterBounds` for a creature source.
  Lane: the same arts plus the spirit body's `onBody` path, after D1.

The seat clamp belongs with #5556, where `heldUrn` reaches the web
vocab: Vorizun's knob crosses the bar line at the diagonal facings
without it.

## Out of scope

Boards A (the twelve binding rituals, #5478, shipped by #5511 and
by #5512), B (the Communing weapon spells, #5514, slices #5555
and #5556) and C (the Restoration spirits and weapon spells, #5559,
slices #5570 and #5571), whose kits this board imports as they are,
the one additive change to `heldUrn` aside. The rest of the Ritualist, by the
plan's cut, which this study keeps: Restoration board E (the heals,
which take board C's mend as the Ritualist's own heal gesture);
Channeling boards F (the spirits), G (the strikes) and H (the rest,
Grasping, Cruel and Destructive Was among them, which take this board's
held ashes with lids of their own); Spawning Power boards I (the
enchantments and Weapon of Renewal) and J (the rest, Energetic, Attuned
and Anguished Was among them, the same). Elite cinematics, mechanics,
sound, intent and game code: the signature hooks, `removalHits`, the
seat clamp in the web vocab, any `OnBodyFrame` field (the pact's
`casterId`), a "died" hit, a refused-interrupt beat and any wire field
are the developer's, on their own cards.
