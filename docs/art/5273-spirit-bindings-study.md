# Communing, the binding rituals: signature study (Ritualist slice, board A)

The first Ritualist slice of the signature visuals epic (#5273), board
A of the ten the Ritualist plan cuts: the twelve Communing binding
rituals. Pain, Anguish, Shadowsong, Dissonance, Disenchantment and
Wanderlust bind a spirit that shoots; Shelter, Union, Displacement,
Earthbind and Soothing bind one that holds an aura over its ground;
Restoration binds one that is spent when it ends. It is the first board
of the epic's Spirit family, so it sets the language the later boards
extend: the binding cast, the spirit's arrival and departure, its shot,
its aura and what it pays. Board B is the rest of Communing (the weapon
spells, Binding Chains, Dulled Weapon, Armor of Unfeeling, Mighty Was
Vorizun, Signet of Ghostly Might); Restoration Magic, Channeling Magic
and Spawning Power follow, boards C to J, listed under Out of scope.

Board A on one sheet: `scripts/assets/5273-spirit-bindings-study.mjs`
draws `5273-spirit-bindings-study.png` (1076 by 5876, 2.33 MiB) with the
kit in `scripts/assets/spirit-study-vocab.mjs`, the family's base kit:
the ghost as the renderer draws it, the ash (flake, drift, gather,
pile), the iron (chain, stake, urn), the three stances, the twelve chest
marks, the bind, the arrival, the departure, the crumble, the shot and
its lands, the pin, the burst, and the nature spirit and the bone minion
to read apart from. Every number on the board is the catalog's
(`packages/game-core/src/skills/catalog/ritualist.ts`,
`catalog/shared.ts`, `statuses/ritualist.ts`) at rank 12, not the
wiki's. A family row, then twelve rows of four beats (the bind, the
arrival, the work, the departure), then three extra rows: the floors,
the reads-apart panels with the twelve at game zoom, and the stack with
the reduced-motion stills and the bind that fails. The study is at 1.4
px per unit; the caster stands left, the spirit takes the middle, a foe
stands top right and an ally bottom right.

![Spirit bindings study](5273-spirit-bindings-study.png)

## Family language

**Spirit is binding.** A dead thing is called out of the air and pinned
to the ground where it stands. Fire bursts outward, Dark pulls toward
the caster, Holy falls from above, Steel is the arrow; Spirit condenses
inward and settles. That one direction decides every beat on the board:

- **The bind lays a chain.** A binding ritual is a long cast, 1.5 to 5
  s. From the caster's hand a chain of iron links is laid toward the
  ground ahead, one link at a time, six at the full cast, with ash rising
  off the hand. A 5 s ritual lays visibly slower than a 1.5 s one. On
  release the chain snaps taut, a stake takes the ground and the last
  link flashes. Interrupted, the links drop loose where they were and
  the ash blows off the hand; nothing arrives.
- **The spirit condenses.** Where it will stand, ash gathers inward from
  a ring 26 units out and the figure forms from above, settling down onto
  its stance; the chains draw taut over the last third. Nothing rises
  from the ground and no smoke pools: that is the Necromancer's rise, and
  the two are drawn side by side in the reads-apart row.
- **The stance is the job.** A spirit that shoots stands with one stake
  and a chain ahead of it. A spirit that holds an aura over its ground
  stands inside three stakes, chained from all sides. Restoration, which
  is spent, stands on an urn with a faint green in its mouth, the only
  standing glow in the family. At any zoom the stance tells the three
  kinds apart before the chest mark can.
- **The mark is the kind.** Each of the twelve wears a 6 unit iron glyph
  on a disc of ash at the chest: one shard, two shards, the shut eye, the
  broken chord, the torn ring, the pin; the roof, the two links, the
  shifted bars, the anchor, the lull; the urn. The mark lights to the
  core white-green for the one beat its payoff really happened, and
  reads on hover otherwise, when the range ring brightens too.
- **It pays in ash.** An aura spirit's payment, and Wanderlust's price,
  shed ash off the torso to the ground: three flakes for a 15 payment,
  five for 30, seven for 51 and 60, read from the amount on the frame.
  The ash piles at the feet and the renderer never cleans it: a wide
  pile under three stakes is a spirit that has paid a lot.
- **It leaves on the wind.** An ended spirit thins and its ash drifts up
  and away, the chains going slack, the stakes and the pile staying a
  breath. Expired, killed and spent are one wind; a killed spirit adds
  three snapped links on the ground, a spent Restoration the tipped urn.
- **The core is the accent.** The epic's Spirit row names ghostly
  grey-green and ash; this board adds no hue. The renderer's ritual
  green `#76c96f` and core `#eaffe4` stay the figure's and the ring's,
  and the core is spent only on a payoff instant: the lit mark, the
  flash on the taut link, the head of the shot, the broken chord's gap.
  The kit's own tones are ash `#8a9088` over ash-dark `#4c524d`, with a
  pale rim `#c9cfc4` on floors darker than the ash (#5289), and iron
  `#222a24` with a lit edge `#b4cfae` for the chain, the stakes, the urn
  and the marks. Nothing is gold (the Ranger's nature spirit), bone or
  violet (the risen), blue or red (the teams).

The art is a layer around the figure, never a recolour or a new
silhouette: #4428's half-figure ghost (`stack-spirits.ts`), its bobbing
wisp, its radius of 12.5 units and its range ring at `auraRadius`
(#3306, solid green, 1.5 px, alpha 0.18 or 0.45 hovered) are drawn on
the board only to situate the kit, and all twelve share that one figure.

## The twelve

Rows 1 to 12, four beats each: the bind (the chain as far as the cast
has run, the stance faint where the spirit will stand), the arrival
(three quarters condensed, the chain just snapped taut), the work, and
the departure. Numbers at rank 12; `spiritBody` makes the level `a +
0.8 (b - a)` and gives 20 health a level.

| Row | Skill              | Cost, cast, recharge | Level, life    | The work                                                                                                                                  | The end drawn                                               |
| --- | ------------------ | -------------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| 1   | Pain               | 5, 1.5 s, 30 s       | 6.6, 126 s     | shot 25 piercing every 2 s, `damage` only: an ash puff at the land                                                                        | expired: silent, the body leaves                            |
| 2   | Anguish            | 25, 1.5 s, 30 s      | 5.8, 39 s      | shot 17; a hexed target takes a second 17 piercing hit: the second shard on the second `damage` event                                     | killed at 116 health: `death`, the chain snapped            |
| 3   | Shadowsong         | 15, 2 s, 30 s        | 5, 30 s flat   | shot 17; Blind 5 s: a band of ash across the eyes on `status-applied`                                                                     | expired, the last frames of the wind                        |
| 4   | Dissonance         | 25, 2 s, 30 s        | 6.6, 22 s      | shot 17; interrupt: the broken chord across the hands on `interrupted`                                                                    | expired early; rebinding is two bodies, never joined        |
| 5   | Disenchantment     | 25, 3 s, 30 s        | 6.6, 35 s      | shot 17; strip one: the torn ring sliding off on `status-removed`                                                                         | expired                                                     |
| 6   | Wanderlust (elite) | 10, 3 s, 45 s        | 6.6, 54 s      | shot 0; a standing target: the pin at its feet on `knocked-down` 2 s, the spirit's ash on its own `sacrifice` 54                          | spent: dies on the third knockdown, `death`                 |
| 7   | Shelter            | 25, 5 s, 45 s        | 6.6, 54 s      | allies in 850 take at most 10% of max health from an attack; `health-lost` shelter 51 on the spirit: the roof lit, seven flakes           | spent: dies on the third payment                            |
| 8   | Union              | 15, 3 s, 45 s        | 6.6, 54 s      | allies take 15 less damage and life steal; `health-lost` union 15: the two links lit, three flakes                                        | expired, a modest pile                                      |
| 9   | Displacement       | 15, 3 s, 45 s        | 8.2, 54 s      | allies block 75%; `attack-blocked` on the ally is the renderer's guard beat, `health-lost` displacement 60 on the spirit is the crumble   | spent: dies on the third block                              |
| 10  | Earthbind          | 15, 3 s, 45 s        | 8.2, 39 s      | foes' knockdowns last at least 3 s; the pin draws taller on a `knocked-down` with `durationSeconds` 3 or more; `health-lost` earthbind 30 | expired                                                     |
| 11  | Soothing           | 25, 5 s, 60 s        | 6.6, 39 s      | foes gain adrenaline half as fast; nothing on the frame, the spirit pays nothing: the standing is the whole look                          | expired, no pile                                            |
| 12  | Restoration        | 10, 3 s, 45 s        | 8.2, 30 s flat | on its end, allies in 850 are raised at 41%: the urn tips, ash runs along the ground to each `resurrected` body and settles in            | nobody to raise: the wind over an upright urn, nothing sent |

What the rows hold to:

- The six shooters stand the same way and end the same way; their marks
  and their lands differ, and every land beyond Pain's puff draws only
  on its own event in the shot's message. A missed, blocked or
  obstructed shot has no event beyond the renderer's float and draws
  nothing.
- The five holders stand the same way; their payments differ only in
  the lit mark and the flake count, and nothing is drawn at the ally or
  the foe for Shelter, Union and Soothing, because nothing on the frame
  names them. Displacement's block plays at the ally as the renderer's
  guard beat already does; Earthbind's longer knockdown plays at the foe
  from the knockdown's own duration.
- Restoration's work is its end. Its arrival is onto the urn, and the urn
  is the one place the family keeps a standing glow, because the spirit
  is a charge.

## Reads apart

- **The twelve from each other.** At 1 px per unit on the shipped ghost
  (row 14, first panel), the stance separates shooters, holders and the
  urn at a glance; the 6 unit marks separate kinds within a stance on
  hover. The marks are built on three families of stroke so neighbours
  never rhyme: shards and the pin are verticals, the eye, the chord and
  the lull are horizontals, the rings (torn, two links, anchor) are
  circles, the roof and the shifted bars are diagonals.
- **From a nature spirit.** The Ranger's spirit is a gold animal with a
  halo (`#ffd96b`, #4428). Spirit has nothing gold and nothing animal;
  the ghost is human and green-grey, and it is chained to the ground,
  which no nature spirit is.
- **From a Necromancer rise.** The risen are bone and flesh with a dark
  rib gap, and they grow up out of a violet smoke pool with splinters
  flying out (`5273-dark-risen-study.md`). The spirit condenses inward
  from a ring of ash and settles down onto stakes. Opposite directions,
  opposite smoke: ash falls and drifts, it never pools.
- **From a player.** The player is the team-ringed disc; the spirit is a
  figure with a wisp, and the kit adds iron at its feet that no player
  ever has.
- **The three ends.** Expired, killed and spent share the wind; the
  snapped links and the tipped urn are the differences, each from a
  real event (`death`, `resurrected`).

## The stack

Shelter, Union and Displacement over one ally (row 15, first panel). One
hit: Shelter and Union both pay in the same step, two crumbles at two
spirits with two floats, while Displacement, which did not block this
one, stands still. The ally shows one reduced number. Nothing joins the
three payments to the hit or to each other: each is its own
`health-lost` on its own spirit. Several shooters on one target are
several weapon messages with their own lands. Two spirits of one kind
do not stand together; the sim decides that before any message, and the
old one leaves as a body leaving.

## Floors

Row 13 puts the kit (an arrival, a payment, the urn, the pin, the broken
chord, a bind in progress) on the palest and the darkest shipped floors.

- Heavenly ground `#e8dfc8`: the ash is darker than the floor and reads
  as ash should; the iron chain and stakes are the family's best mark on
  pale stone. Nothing is lost.
- Wet sand `#878472`: the risk. Ash shares the sand's value; the
  ash-dark corner on every flake and the iron under every chain carry
  the kit, and the marks sit on the ghost's green, not on the sand.
- Training Ground grass `#353926`: ash is paler than the floor, so every
  flake takes the pale rim (#5289), the one rule the kit has for a dark
  floor. The chain reads by its lit edge, the stakes by their lit face.
- The hall `#3a3834`, the darkest floor: the family's best. Rimmed ash
  against near-black reads from across the arena and the three-stake
  stance is a clear triangle. The urn nearly goes; its green mouth
  carries it.

## Reduced motion

- The arrival is a still: the cast releases to the taut chain and the
  stake, and the spirit is simply standing on its stance with the mark
  lit for one frame. No gathering ash, no settling. The renderer's bob is
  already 0 under reduced motion (#4428).
- The payment is the mark lit and the float, and the pile grows by its
  band; no falling flakes.
- The departure is the figure at half alpha for the vanish seconds, then
  gone, with the stakes and the pile left; no drift.
- The lands are stills: the band, the chord, the torn ring at its
  half-way frame, the pin.

## For the renderer

Checked against `origin/main` game-core, `combat-feedback.ts`,
`skill-signatures.ts`, `minion-blows.ts` and `dark-risen.ts`. Every
payoff look keys on a frame field; nothing keys on time.

- **Which spirit is which.** All twelve bodies carry the look
  `binding-spirit`. The sim's creature holds its summoning `skillId`
  (used by the burst), but `WireCreature` does not: it has `ownerId`,
  `kind`, `look`, `mode`, `armedAttack`, `leaderId` and `auraRadius`.
  The body's `name` is the catalog's English skill name, set in
  `attackingSpirit`, `protectiveSpirit` and `burstingSpirit`, unique per
  spirit, and `bodyName` translates only the rat today. This study asks
  for **`skillId` on `WireCreature`** as the one explicit server-derived
  field the epic allows (as #5472 did): a name is a label, ADR-0050
  points labels toward translation, and the kind decides the stance and
  the mark for the whole life of the body. Until it lands, the arrival,
  the departure and the crumble are look-keyed and play for every
  binding spirit the same; the stance and the mark are the only
  kind-keyed shapes and wait for the field. The art never pairs a cast
  with a new body by time.
- **The bind.** The cast is the `cast` hook (`CastArt`, `CastFrame`:
  hand, feet, beat growing, released or stopped) on each of the twelve
  skill ids in `RITUALIST_SIGNATURES`, which is empty today. The chain
  is laid from the hand toward the ground 50 units ahead over the cast,
  released snaps it, stopped drops the links. It is drawn at the caster
  and ends with the cast; nothing of it needs `casterBounds`.
- **The arrival.** There is no summon event. A new body with the look
  `binding-spirit` appears in the snapshot, and the arrival plays on the
  renderer's first sight of it at its position, as `risenChanges` does
  for `RISEN_LOOKS` (not on the scene's first snapshot). The `spirit-up`
  sound already fires on a new `kind === "spirit"` creature in earshot,
  so the arrival is the look the sound already has.
- **The departure.** Three ends, one wind. An expired spirit sends
  nothing: the sim adds it to its leaving set and the body is gone next
  snapshot ("no death, so nothing answers it"), so the wind plays at the
  body's last seen position when it leaves without an event, the risen's
  fallback. A killed spirit sends `death`: the wind with the snapped
  links. `creature-destroyed` is sent only for a spirit destroyed by a
  skill, none of them on this board; it plays the plain wind. The
  issue's note that expiry sends `creature-destroyed` is not what the
  sim does.
- **The shot.** Pain, Anguish, Shadowsong, Dissonance, Disenchantment
  and Wanderlust attack as creatures: a `cause: "weapon"` message with
  the spirit as `sourceId`, `skillId` undefined and the weapon
  `unarmed`, which `signatureStrikeOf` never reads. `minionBlowOf`
  (`minion-blows.ts`) already reads any owned creature's weapon message
  with its look and its events; the spirit's shot goes the same way,
  keyed on the spirit body and its kind, reading: `damage` (Anguish's
  double is a second `damage` event on the same target in the one
  message; the second shard draws on the second event), `status-applied`
  blind (the band), `interrupted` (the chord), `status-removed` (the
  torn ring), `knocked-down` on the target with `sacrifice` on the spirit
  (Wanderlust: `lose-health` with no recipient falls on the hitter as a
  sacrifice, not a `health-loss`; the pin keys on the knockdown, the ash
  on the sacrifice). `attack-missed`, `attack-blocked` and
  `attack-obstructed` carry no payoff and draw nothing beyond the
  renderer's float. The dart itself is the renderer's projectile for
  `SHOOTING_LOOKS`.
- **The aura.** Shelter, Union, Displacement, Earthbind and Soothing sit
  at `creature.aura` on the summon, which `ownStatusesOf` does not walk
  (it recurses only into `effects`), so no `onBody` hook maps to them
  today and no worn mark is drawn on the protected or afflicted bodies.
  This board needs none: every payment is a `health-lost` event on the
  spirit with its `statusId`, in a message with cause `skill`, no
  `sourceId` and no `skillId`; the crumble and the lit mark key on that
  event landing on a `binding-spirit` body, with the amount choosing the
  flake count. Displacement's block is `attack-blocked` on the ally, the
  renderer's guard beat (#5392) as it is; the thread from spirit to ally
  is cut, since the two events are in two messages and the epic bans a
  timing join. Earthbind's longer knockdown is `knocked-down` with
  `durationSeconds` on the foe (3 against the plain 2; `knockdownTotal`
  on the actor is the renderer's bar), and the taller pin draws from
  that number. Shelter's cap and Union's reduction send nothing on the
  ally; a thread would need a server-derived field and is cut. Soothing
  sends nothing and pays nothing: its look is the standing only.
- **The burst.** Restoration's end is logged with the **owner** as
  `sourceId`, `skillId` `ritualist.restoration` and `resurrected` events
  (`targetId`, `healthFraction`), no `area`, on kill, destroy or expiry
  alike. The spirit's position is not in the message; the body leaves in
  the same step, and the urn tips at its last seen position, the same
  state the wind uses. The ash runs to each raised body by its id. A
  burst that raises nobody sends nothing and draws the plain wind.
  Nothing is drawn at the owner, so `casterBounds` is not needed.
- **The figure, the wisp, the ring, the bars, the floats and the cues**
  are the renderer's. The chain, the stakes, the urn, the three stances,
  the twelve marks, the bind, the arrival, the wind, the crumble, the
  pile, the puff, the second shard, the band, the chord, the torn ring,
  the pin and the burst are this board's.

## Out of scope

The rest of the Ritualist, by the plan's cut, which this study keeps: the
spirits of Restoration Magic (board C: Life, Recovery, Recuperation,
Rejuvenation, Preservation) and of Channeling Magic (board F: Agony,
Bloodsong, Destruction, Gaze of Fury, Nightmare, Splinter, Wailing) take
this board's stances as they are, the holders on three stakes and the
shooters on one, with their own marks; nothing in B to J needs a new
stance. Communing board B (Brutal, Ghostly, Guided, Sundering and Vital
Weapon, Weapon of Quickening, Binding Chains, Dulled Weapon, Armor of
Unfeeling, Mighty Was Vorizun, Signet of Ghostly Might); Restoration
board D, the items (Blind, Generous, Lively, Protective, Pure, Resilient,
Vocal, Defiant, Tranquil, Vengeful Was ..., Death Pact Signet,
Spiritleech Aura); board E, the heals (Flesh of My Flesh, Ghostmirror
Light, Mend Body and Soul, Mending Grip, Soothing Memories, Spirit
Light, Spirit Transfer, Wielder's Boon, Cautery Signet, Draw Spirit);
Channeling board G, the strikes (Channeled Strike, Essence Strike,
Spirit Boon Strike, Spirit Burn, Spirit Rift, Spirit Siphon, Wielder's
Strike, Gaze from Beyond, Ancestors' Rage); board H, the rest
(Caretaker's Charge, Clamor of Souls, Offering of Spirit, Lamentation,
Painful Bond, Renewing Surge, Cruel Was Daoshen, Destructive Was Glaive,
Grasping Was Kuurong); Spawning Power board I, the enchantments (Boon of
Creation, Explosive Growth, Ghostly Haste, Renewing Memories, Sight
Beyond Sight, Spirit's Gift, Wielder's Remedy, Spirit Channeling,
Spirit's Strength, Wielder's Zeal, Weapon of Renewal, Empowerment);
board J, the rest (Anguished, Energetic, Attuned Was ..., Signet of
Binding, Signet of Creation, Ritual Lord, Soul Twisting, Doom, Feast of
Souls, Rupture Soul, Spirit to Flesh, Consume Soul, Reclaim Essence).
Elite cinematics, mechanics, sound, and game code: the `skillId` field,
the signature hooks and the aura walk are the developer's, on their own
cards.
