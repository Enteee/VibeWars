# Restoration, the spirits and the weapon spells: signature study (Ritualist slice, board C)

The third Ritualist slice of the signature visuals epic (#5273), board
C of the ten the Ritualist plan cuts: the binding rituals and the weapon
spells of Restoration Magic. Recuperation, Life, Preservation,
Rejuvenation and Recovery bind a spirit that mends; Weapon of Warding,
Spirit Light Weapon, Weapon of Remedy, Vengeful Weapon, Xinrae's Weapon,
Resilient Weapon and Weapon of Shadow lay a spirit's guard on an ally's
weapon. With boards D (the items) and E (the heals) these are the 32
Restoration Magic skills in the catalog. The board is the first to draw
a **healing spirit**, so beside extending board A's language it sets
the healing-spirit language (a spirit's work runs out of it along the
ground and climbs into the ally from the feet: the mend) that
Channeling board F's spirits reuse, and it puts board B's weapon-spell
language on the **defensive** weapon spells (the band across the blade
at the hand, the one-link cuff of a steal-back) that Spawning board I's
Weapon of Renewal reuses.

Board C on one sheet: `scripts/assets/5273-spirit-mend-study.mjs`
draws `5273-spirit-mend-study.png` (1076 by 6678, 2.78 MiB) with the
kit in `scripts/assets/spirit-mend-vocab.mjs`, which imports board A's
`spirit-study-vocab.mjs` (the `SPIRIT` palette, `flake`, `ashDrift`,
`ashGather`, `ashPile`, `chain`, `stake`, `urn`, the three stances, the
bind, the wind, the crumble, the burst, the ash blind) and board B's
`spirit-weapon-vocab.mjs` (the lay, the cuff, the tag grammar, the
shed, the Steel hand and weapon pose), and adds on top: `mendMark` (the
five chest marks), `lidUrn`, `mendSpirit`, `mendArrive`, `mendDepart`,
`mend`, `mendThread`, `lifeRain`, `quietCrumble`, `guardTag` (the seven
tags), `guardBand`, `guardCuff`, `wornGuard`, `settleGuard`,
`shedGuard`, `stealBack` and `cleanse`. Nothing in it recolours board A
or B. Rows 0 to 12 are the family and the twelve skills at 1.4 px per
unit, four beats each; rows 13 to 16 are the floors, two reads-apart
rows and the stack with the reduced-motion stills. Numbers are the
catalog's at rank 12 (`packages/game-core/src/skills/catalog/
ritualist.ts`, `statuses/ritualist.ts`), checked on `origin/main`.

![Spirit mend study](5273-spirit-mend-study.png)

## Family language

Board A: Spirit is binding, a dead thing condensed out of the air and
pinned to the ground by iron. Board B: its power laid on a living body
by a chain to the hand. Board C adds one idea on each: **the dead thing
mends, and the mend climbs.**

- **The mend.** A Restoration spirit's heal leaves it as ash running
  along the ground (board A's run, the burst's gesture) from the
  spirit's feet to the ally's, and climbs the ally from the feet: ash
  condenses inward at the hem (`ashGather`), a thread of the core rises
  from the hem to the chest with two green risers beside it, and
  settles in. Spirit settles, so its heal **rises from the ground**
  where a Monk's falls from above in gold light and a Necromancer's is
  pulled through the air in violet. Both ends of the thread are one
  message's, the spirit its source and the ally its target: no join.
- **The menders** stand on board A's stances with their own chest
  marks, iron on a 4.2 u ash disc, lit the frame the work happened:
  Recuperation, Rejuvenation and Recovery (auras) in three stakes;
  Preservation (one ally at a time, as a shooter shoots one foe) on one
  stake facing its pick; Life on the urn. The five marks: **the
  ladder** (Recuperation, the pips), **the hourglass** (Life, the
  seconds it lived), **the drop** (Preservation, one heal), **the
  pulse** (Rejuvenation, once a second), **the taper** (Recovery, a
  condition running out).
- **The lidded urn.** Life does nothing alive, and its urn says so: an
  iron lid with a knob sits on board A's urn from the first frame,
  nothing leaks. At its end the lid lifts off, a column of ash rises
  out of the urn and **rains** down onto every ally the burst healed,
  where the mend climbs. Restoration tips its urn and pours **along the
  ground** to the dead it raises. Same stance, two ends, apart at a
  glance: up and over against along and down, standing bodies against
  lying ones.
- **The quiet payment.** Rejuvenation pays 9 health a heal, several
  times a second with a hurt party. Its crumble is one flake off the
  torso a payment, keyed on its status id, where board A's `flakesFor`
  (shipped, amount-keyed, untouched) would bury the spirit in its own
  pile. The pile still grows and caps as board A's does.
- **The guard.** The seven weapon spells take board B's lay, cuff, tag
  and shed as they are. The band is different: board B's ash runs
  along the blade from hand to tip, a power in the edge; board C's lies
  **across** the blade just past the hand, a bar of flakes like a
  crossguard, a guard on the hand. One rule tells an offensive weapon
  spell from a defensive one at any zoom, before the tag. The bar by
  kind: Warding's heavy and dark; Spirit Light's pale with the core in
  its middle; the three steal-backs' thin, Remedy's hooked back toward
  the body, Xinrae's doubled by the cap bar; Resilient's two bars
  crossed, a knot, at three quarters alpha until a hex or condition
  pulls it tight with core at the crossings; Shadow's with three folds
  of ash hanging under it. The tags: **the shield**, **the lantern**,
  **the hook**, **the fang**, **the barred fang**, **the knot**, **the
  veil**.
- **The one-link cuff.** Remedy, Vengeful and Xinrae's are spent on
  one hit, so they wear one link, board B's rule for Ghostly Weapon.
- **The steal back** is the mend turned on a foe: ash runs along the
  ground from the offender's feet to the bearer's and climbs the
  bearer, the cuff springing in the same frame. Grey ash on the ground,
  never the Necromancer's violet smoke through the air.
- **Colour.** Board A's: ash, ash-dark, ash-pale on dark floors, iron
  with a lit edge, the renderer's green and core. The core is spent on
  the mend's climb, a lit mark or tag, the block's flare, the head of a
  thread that arrived. No gold on the three elites: Preservation's one
  stake, Spirit Light's pale bar and Remedy's hook are their marks.
  Nothing here is gold, violet or bone.

## The twelve

Numbers at rank 12. Levels are `spiritBody`'s (20 health a level);
durations are the status's.

| Row | Skill                | Cost, cast, recharge | Level, life | The look                                                                                                               | End                     |
| --- | -------------------- | -------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| 1   | Recuperation         | 25, 3 s, 45 s        | 8.2, 39 s   | three stakes, the ladder; the +3 pips on allies are the renderer's; no event, no thread: the standing                  | expired, the wind       |
| 2   | Life                 | 10, 3 s, 20 s        | 8.2, 20 s   | the lidded urn, the hourglass; nothing for 20 s; at its end the lid lifts and the ash rains on each healed ally        | the burst, the rain     |
| 3   | Preservation (e)     | 5, 3 s, 20 s         | 8.2, 90 s   | one stake facing its pick, the drop; every 4 s the thread to the most hurt ally and the mend, the drop lit             | killed, snapped links   |
| 4   | Rejuvenation         | 10, 3 s, 30 s        | 13, 78 s    | three stakes, the pulse, the earshot ring; a second, a thread to each healed ally; one quiet flake a payment           | spent, a wide pile      |
| 5   | Recovery             | 15, 3 s, 30 s        | 8.2, 54 s   | three stakes, the taper; conditions run out sooner and nothing says so: the standing                                   | expired, the wind       |
| 6   | Weapon of Warding    | 10, 1 s, 8 s         | 7 s         | the heavy bar, the shield; a block lights the bar and the cuff while the status is worn                                | the shed in the swing   |
| 7   | Spirit Light W. (e)  | 5, 1 s, 5 s          | 10 s        | the pale bar with the core, the lantern; the heal is in the tick, the work is cut                                      | expired, the shed       |
| 8   | Weapon of Remedy (e) | 3, 0.25 s, 3 s       | 8 s         | one link, the hooked bar, the hook; the steal back along the ground, the mend, a flake off a shoulder a condition shed | the steal, a plain fade |
| 9   | Vengeful Weapon      | 5, 0.25 s, 3 s       | 8 s         | one link, the thin bar, the fang; the steal back                                                                       | the steal, a plain fade |
| 10  | Xinrae's Weapon (e)  | 5, 0.25 s, 3 s       | 8 s         | one link, the doubled bar, the barred fang; the steal back; the cap is cut                                             | the steal, a plain fade |
| 11  | Resilient Weapon     | 10, 1 s, 6 s         | 10.2 s      | the knot, dim until a hex or condition pulls it tight; the +5 pips are the renderer's                                  | expired, the shed       |
| 12  | Weapon of Shadow     | 10, 1 s, 20 s        | 5.8 s       | the bar with folds, the veil; board A's ash blind at the foe's eyes on both riders                                     | expired, the shed       |

Notes on the rows:

- The three aura menders send nothing for their aura (`#projectAuras`
  logs no `status-applied`); their allies wear the status in the
  snapshot and the renderer's pips and icons do the rest. Recuperation
  and Recovery pay nothing, so the standing spirit, its ring and its
  mark are the whole look, as board A's Soothing. A worn mark on the
  allies waits on the aura walk (§ For the renderer).
- Life's heal grows with the seconds it lived, up to 116 at 20 s. The
  column and the rain are the same for a 6 and a 116. Nobody hurt in
  range: the message has no events and the plain wind plays.
- Preservation picks the most hurt non-spirit ally; at full health it
  picks nobody (`applyHeal` sends no `heal` at full Health) and nothing
  is drawn. The thread is drawn from the spirit, so it needs
  `casterBounds` with the spirit as the frame's caster.
- Rejuvenation's spirit has 260 health, some thirty payments: a hurt
  party spends it in under a minute, a death with no killer. Its ring
  is earshot, not spirit range, the one ring on the board that tells a
  spirit apart.
- Weapon of Warding's block is the renderer's guard beat (#5392), an
  `attack-blocked` on the bearer that names no source. The flare keys
  on it **while `weapon-of-warding` is in the bearer's `worn`**, a
  snapshot read. A bearer also under Displacement or a stance flares
  the same for a block those made. Kept, and said: the flare says "the
  bearer blocked while wearing Warding", which is true.
- Weapon of Warding's end on attacking is a `status-expired` in the
  bearer's own swing message, so the shed plays in the swing. Warding
  draws the shed on every end beat, `endedBySwing` or not and whatever
  `spentBy` says; the block flare is on the guard beat, so nothing else
  draws its end.
- Spirit Light Weapon's heal is folded into the per-tick `heal` of the
  bearer's degeneration message with every other regeneration, no skill
  id: the work is cut, the float is the renderer's. A brighter "near a
  spirit" state would recompute the sim's earshot rule from positions
  on the client, a heuristic: cut.
- The three steal-backs fire a trigger message sourced by the
  **Ritualist** (the status's caster, not the bearer) with `life-stolen`
  on the offender, `heal` on the bearer (Remedy also up to two
  `status-removed`) and `status-expired` on the bearer. That
  `status-expired` rides a skill-caused message, so the end beat
  arrives with `spentBy` set to the weapon spell: the end beat then
  draws only a plain fade of the bar, and the steal back draws the
  ash shed itself, running off the bar into the ground. The full shed
  plays only on an end beat with `spentBy` null. The thread runs
  offender to bearer, both in one message; nothing is drawn at the
  Ritualist. Xinrae's cap is inside the foe's damage amount and nothing
  names it: cut. Vengeful's and Xinrae's steal backs look alike but for
  the tag and the second bar, as they are alike in play.
- Resilient's active state reads the bearer's `worn` ids through the
  catalog's category, board B's Brutal suppressed state in reverse:
  kept. The 24 armour is never shown.
- Weapon of Shadow's hit rider is a skill message sourced by the
  bearer; the struck-back rider a trigger message sourced by the
  Ritualist; both carry `status-applied` `blind` on the foe. One look
  for both, board A's ash blind (Shadowsong's) at the foe, the veil lit
  for the frame. A thread back to the bearer cannot key on the source:
  cut.

## Reads apart

- **The five menders from each other and from board A's twelve** (row
  14, panel 0, at 1 px per unit): the stance first (three stakes, one
  stake, urn), the mark second, the lid third. The ladder, the
  hourglass, the drop, the pulse and the taper are each one glyph of
  two strokes, apart from board A's shards, roof, links, bars, anchor,
  lull and urn at game size. Life's lid is the only flat iron top on an
  urn. Among the three aura menders, Rejuvenation's tighter ring is a
  further read.
- **Life's end from Restoration's burst** (row 14, panel 1): the lid
  lifted beside the head and a column standing up out of the urn,
  raining onto standing bodies, against a tipped urn pouring along the
  ground to a lying one. Direction and posture, from the same stance.
- **The seven guards from each other and from board B's six** (row 14,
  panels 2 and 3): across against along is the first read at any zoom.
  Among the seven at game zoom the bar's weight carries it (heavy,
  pale with a core dot, thin, crossed with core, folded) and the
  one-link cuff marks the three steal-backs; hook against bare against
  doubled is small at 1 px per unit, and the tag at the cuff is the
  honest read there.
- **The three steal-backs from a Necromancer's steal** (row 15, panel
  0): grey ash along the ground against violet smoke through the air,
  the mend climbing the bearer against the Dark pull to the caster's
  chest. Among the three, Remedy's flakes off the shoulders when it
  shed a condition; else the tag.
- **Warding's block from a Monk's or a Warrior's guard** (row 15, panel
  1): one event, three places. Warding lights the bar and the cuff on
  the weapon hand; a Monk's Guardian flares its gold arc before the body
  (`holy-guard.ts`) on the brass ring; a Warrior's stance has its ring
  at the feet and flares nothing.
- **The mend from a Monk's heal and the Ranger's spirit** (row 15,
  panel 2): grey rising from below against gold falling from above;
  the gold stag heals nothing here and is nothing like a grey ghost in
  iron.
- **The rings** (row 15, panel 3) are the renderer's from `auraRadius`
  (#3306): spirit range for Recuperation and Recovery, earshot for
  Rejuvenation, none for Preservation and Life, whose stance carries
  them.

## The stack

- **Three auras on one ally** (row 16, panel 0): Recuperation,
  Rejuvenation and Recovery round a hurt, conditioned ally. The ally
  wears three statuses and shows the renderer's pips and icon; only
  Rejuvenation's thread is drawn, because only it sends a message.
  Nothing on the ally's body stacks, since no worn mark exists for an
  aura status yet, and when the aura walk lands, the three marks sit on
  the renderer's status row, not on the figure.
- **One weapon spell a body** (row 16, panel 1): `weapon-spell` is an
  exclusive category (`skills/status.ts:97`) and `apply` ends the old
  one through `removeByCategory` with **no event**. One
  `status-applied` for the new, the old gone from the snapshot: the
  shed of the old bar and the settle of the new play in the same
  frame, board B's replacement as it is.
- **A guard on a mended body**: the mend climbs the torso's middle, the
  guard sits on the weapon hand; a Remedy steal back shows both at
  once without a clash (row 8, panel 2).
- **Board A's spirits beside board C's**: a Shelter and a Recuperation
  on the same ground differ by mark only, both aura holders in three
  stakes. That is right: they are the same kind of thing, and the mark
  is what a player reads at the chest.

## Floors

Row 13, the four shipped floors, the kit on each: a Preservation thread
to an ally, Life's lidded urn, a worn Warding, a steal back.

- Heavenly ground `#e8dfc8`: the ash is darker than the floor; the
  thread reads as a grey run on pale stone, the climbing core as the
  one light thing on the body. The iron lid and the bar are the
  family's best marks here.
- Wet sand `#878472`, the risk: the flakes share the sand's value, so
  the thread's ash-dark underline carries the run and the core head
  says where it arrived; the bar holds by its ash-dark stroke, the lid
  by its iron. The mend's green risers hold on any floor.
- Training Ground grass `#353926` and the hall `#3a3834`: every flake
  takes board A's pale rim (#5289) and the thread is a bright trail
  along the ground; the bar is a pale dusting across the blade; the lid
  reads by its lit ring and knob. On the hall the steal-back's run and
  the mend's run are the same trail, and the tag lit at the cuff tells
  the steal.

Nothing reaches `r+8` over any body: the mend tops out at the chest
(18 u up), the tags hang at hand height, Life's column rises from the
urn, at the feet, to 26 u, under the spirit's own bar at 32 u.

## Reduced motion

- **The work**: a still. The thread lies whole along the ground and the
  mend stands at its full height for the frame, no running flakes and
  no climbing; the mark or the tag is lit. The renderer's float
  carries the number. The same still for Preservation's pulse,
  Rejuvenation's second and a steal back.
- **The land**: board B's still, the cuff shut and the bar laid with
  the tag lit one frame, no gathering ash.
- **The end**: the worn art at half alpha for the shed's 0.5 s, then
  gone; no springing links, no drifting ash. Life's end is its lid off
  and the figure at half, the healed allies' mend standing at full for
  one frame, no column and no rain. Board A's wind is already a fade
  under reduced motion.
- **The standing** (stances, marks, lid, rings, bars) is still art and
  does not change.

## For the renderer

Checked against `origin/main` game-core, `packages/game-session/src/
wire.ts`, `apps/web/src/render/combat-feedback.ts` and
`skill-signatures.ts` (hooks `cast`, `projectile`, `impact`, `onBody`).
Every payoff look keys on a frame field; nothing keys on time or on an
amount, and the study adds no wire field.

- **The bind** is board A's `cast` art on the five spirit ids, as it
  is. **The arrival and the departure** are board A's wind on a new
  `binding-spirit` body whose `skillId` (`WireCreature.skillId`,
  `p2p.ts:747`) names the kind. Today `SPIRIT_KINDS`
  (`spirit-vocab.ts:60-73`) lists board A's twelve and `spiritKind`
  returns nothing for the five, so they arrive and leave on the wind
  with no stance and no mark. **The five entries, their stances (aura,
  aura, shot, aura, and Life's lidded urn) and the five marks are the
  developer's, on the slice card.** The lid is a new stance variant
  drawn on board A's urn, not a fourth stance.
- **The thread and the mend** (Preservation, Rejuvenation) are
  `impact` art on a `cause: "skill"` message whose `sourceId` is the
  spirit and whose events are `heal` on allies. Both ends are in the
  message. The thread is drawn from the source, so the art needs
  `casterBounds` (#5403, an optional method on the signature type,
  `skill-signatures.ts:438`) with the spirit resolved as the frame's
  caster; check that the impact frame resolves a creature source. No
  Ritualist art implements `casterBounds` yet: the developer's. A
  message with no `heal` (everyone full) draws nothing.
- **Life's rain** is `impact` art on the burst message: `sourceId` the
  owner, `skillId` `ritualist.life`, `heal` events, no `area`, no
  position. The body leaves the same step; the rain plays at its last
  seen position as `restorationBurstOf` does (`spirit-bindings.ts:538`,
  which matches `ritualist.restoration` only; Life needs its own
  match). Nothing is drawn at the owner, so no `casterBounds`. No
  range ring: `auraRadius` is `null` for Life and Preservation
  (`creatureAuraRadius`, `simulation.ts:649-651`), and the burst radius
  is not on the wire. **Cut**, not invented.
- **The quiet crumble** keys on `health-lost` with `statusId`
  `rejuvenation` on a `binding-spirit` body, the same event board A's
  crumble reads (cause `skill`, no `sourceId`, no `skillId`). The
  shipped `flakesFor` (`spirit-bindings.ts:165-167`) stays as it is;
  Rejuvenation's spirit, keyed on its status id, draws one flake a
  payment instead. The spirit pays only when the heal was above zero.
- **The worn marks on allies under an aura** do not exist yet:
  `ownStatusesOf` (`skill-signatures.ts:781-812`) walks `skill.effects`
  and never a summon's `creature.aura`, so no `onBody` maps
  `recuperation`, `rejuvenation` or `recovery` on an ally. This board
  draws none and needs none: no payoff depends on them. The walk is
  web-only plumbing and the developer's, on a card of its own; when it
  lands, the ladder, the pulse and the taper are the marks to use, on
  the status row.
- **Recovery's payoff is cut**: nothing on the frame says a condition
  ran out sooner.
- **The lay and the land** of the seven weapon spells are board B's:
  the `cast` hook at the caster, ending with the cast; the `impact`
  hook on the cast's own message, `status-applied` for the status on
  the bearer. **The worn looks** are `onBody` art on the bearer under
  its status id, a layer on the figure using the frame's `tip` and
  `facing` for the blade, never a recolour or a new silhouette.
- **The shed** plays on the status leaving the snapshot with no event
  (expiry, replacement by another weapon spell) and, for Warding, on
  `status-expired` `weapon-of-warding` in the bearer's own swing
  message (`weapon-attack.ts:1199-1211`), so `endedBySwing` holds.
- **Warding's flare** keys on the renderer's guard beat (an
  `attack-blocked` on the bearer, `combat-feedback.ts`) while
  `weapon-of-warding` is in the bearer's `worn`. The event names no
  source; the ambiguity is accepted and written above.
- **The steal backs** are `impact` art on the trigger message
  (`triggers.ts:573-668`): `sourceId` the Ritualist, `skillId` the
  weapon spell, `life-stolen` on the offender, `heal` on the bearer,
  Remedy's `status-removed` on the bearer, `status-expired` on the
  bearer. The art's bounds must cover both hits; nothing is drawn at
  the frame's caster, so no `casterBounds`. The `status-expired` is
  in a skill-caused message, so `SpentEnds` hands the end beat
  `spentBy` = the weapon spell (`guard-beats.ts:162-170`), and the end
  beat and the impact fire together. The split: **the end beat with
  `spentBy` set draws the plain fade only** (the bar at half alpha for
  0.5 s, no flakes, no run); **the impact draws the steal back and the
  ash shed**, the bar's flakes running off into the thread. The full
  shed on the end beat plays only with `spentBy` null (expiry,
  replacement). A trigger message with no `life-stolen` and no `heal`
  hit (the steal union-cut to nothing at full Health) draws no impact,
  and the plain fade is all the end shows.
- **Remedy's cleanse** rides `status-removed` on the bearer, which
  makes no hit of its own (`combat-feedback.ts:450-458`): with the
  bearer at full Health there is no `heal` and so no bearer hit. The
  art asks for `removalHits: true` so the bearer's hit exists on the
  removal alone. The flakes are one per entry in the bearer hit's
  `removedIds`, left shoulder then right, capped at two by the status;
  nothing removed, no flakes, the steal back draws as Vengeful's.
- **Resilient's active state** reads the bearer's `worn` ids through
  the catalog's category, as board B's Brutal reads its enchantments.
- **Weapon of Shadow's blind** is `impact` art at the `status-applied`
  `blind` target on either rider (the bearer's skill message, the
  Ritualist's trigger message), board A's ash blind as shipped for
  Shadowsong.
- **Spirit Light's work, Xinrae's cap, Resilient's armour, Warding's
  and Resilient's regeneration** have no event or amount of their own
  on the wire: cut, the renderer's pips and floats say what they say.
- **The figure, the wisp, the ring, the bars, the pips, the floats,
  the icons and the cues** are the renderer's. The five marks, the
  lid, the thread, the mend, the rain, the quiet crumble, the seven
  tags, the bar in its seven kinds, the steal back and the cleanse are
  this board's.

## Slices

The board cuts in two by what the developer touches:

- **C1, the spirits** (Recuperation, Life, Preservation, Rejuvenation,
  Recovery): the five `SPIRIT_KINDS` entries with the lid, the five
  marks, the thread and the mend on `impact` with `casterBounds`,
  Life's rain, the quiet crumble. Lane: the spirit renderer.
- **C2, the weapon spells** (the seven): the seven tags and bars on
  `onBody`, the lay and the land, the shed with Warding's swing end,
  the guard flare, the steal back and the cleanse, Resilient's active
  state, Shadow's blind. Lane: the weapon-spell renderer, after board
  B's slices (#5555, #5556) so the cuff, the tag and the shed exist.

The aura walk in `ownStatusesOf` is neither slice's and comes on its
own card when a board needs it; this one does not.

## Out of scope

Boards A (the twelve binding rituals, #5478, shipped by #5511 and
by #5512) and B (the Communing weapon spells, #5514, slices #5555
and #5556), whose kits this board imports as they are. The rest of the
Ritualist, by the plan's cut, which this study keeps: Restoration
boards D (the items, which take board B's held urn with their own lids
and tags) and E (the heals, which take this board's mend as the
Ritualist's own heal gesture); Channeling boards F (the spirits, which
take `mendSpirit` with their own marks and board A's shot for the
shooters), G (the strikes) and H (the rest, the "Was" items among
them); Spawning Power boards I (the enchantments and Weapon of Renewal,
which takes the cuff and the bar) and J (the rest). Elite cinematics,
mechanics, sound, intent and game code: the `SPIRIT_KINDS` entries, the
signature hooks, `casterBounds` on the Ritualist arts, the `worn` reads
for Warding's flare and Resilient's state, and the aura walk are the
developer's, on their own cards.
