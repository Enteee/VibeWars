# Wilderness Survival, the venoms: signature study (Ranger slice, board H)

Part of #5273. Board H of the Ranger's line: the two Wilderness
Survival attack skills, Poison Arrow and Incendiary Arrows, the four
Wilderness Survival preparations, Apply Poison, Kindle Arrows, Ignite
Arrows and Choking Gas, the Wilderness Survival signet Poison Tip
Signet, and Antidote Signet, the no-attribute self cleanse board G sent
here to sit beside the poison it cures. The board is
[`5273-steel-venoms-study.png`](5273-steel-venoms-study.png), drawn by
`scripts/assets/5273-steel-venoms-study.mjs` from
`scripts/assets/steel-venom-vocab.mjs`. That vocabulary stacks on board
G's `steel-wild-vocab.mjs` and through it on board F's footwork, board
E's preparation kit (the spark take and the fletch at the quiver slot),
board C's rim rule and board A's arrow, smear and strike. The doc is the
reasoning and the renderer notes.

The board takes boards A to G whole: the point, the smear, the strike
and the standing shaft
([`5273-steel-arrows-study.md`](5273-steel-arrows-study.md)), the pin
([`5273-steel-interrupts-study.md`](5273-steel-interrupts-study.md)),
the arrow that changes
([`5273-steel-volleys-study.md`](5273-steel-volleys-study.md)), the
plain arrow that pays
([`5273-steel-payoffs-study.md`](5273-steel-payoffs-study.md)), the
fletch at the quiver slot
([`5273-steel-preparations-study.md`](5273-steel-preparations-study.md)),
the vane on the band
([`5273-steel-footwork-study.md`](5273-steel-footwork-study.md)) and
the wild on the Ranger
([`5273-steel-wild-study.md`](5273-steel-wild-study.md)). It adds **one
idea across all eight: the Ranger's arrows carry something.** Poison,
fire or gas rides the arrow or the blow onto the foe, and one signet
takes poison back off the Ranger. Board A's arrow and strike are kept
whole; board H puts a thing ON them, in the colour of the condition it
becomes. Every payoff is a message of its own: the attack's message, or
the preparation's or signet's rider message under its own skill id.
What separates the eight is the shape at the entry and which message it
came in: `damage`, `applied`, `burned`, `interrupted`, `removedIds`,
`targeted`, `endedBySwing`, `spentBy`. Poison and burn lengths, the
fire damage, the damage delta and the count of foes are amounts and
never drive a look.

The board is eleven rows of four panels at 1.4 px/u, 1076 by 4076 px,
1688 KB: the family row, one row per skill in its beats, the floors row
and the reads-apart row. Every panel was inspected at the board's own
size and the reads-apart row at 1 px/u.

## Family language

- **Board A's arrow, kept whole.** Nothing on this board touches the
  arrow in flight. `WireProjectile` carries `attackSkillId` and nothing
  about the shooter's preparations or signets, so an arrow is never
  drawn poisoned, kindled, ignited or gassed on its way. Poison Arrow
  flies as board A's elite arrow, the gold hairline on the smear;
  Incendiary Arrows as board C's fan, one fanned smear per foe with the
  hairline, as Barrage's; a prepared plain shot flies as the renderer's
  plain sprite. The thing the arrow carried shows only when its message
  says it landed.
- **The venom.** The renderer's bubble green `#b4d62c`, the colour of
  the poisoned cue's bubbles, edged dark so it holds on grass. Three
  shapes for the three poisons, apart by message only:
  - the **burst**, three drops thrown back along the flight from the
    entry, the elite's gold ring at it: Poison Arrow's land;
  - the **smear**, one streak running down from the entry to a drip:
    Apply Poison's rider;
  - the **tip**, one bead in an iron collar at the entry: Poison Tip
    Signet's rider.
- **The ember.** The renderer's flame `#ffa657`, the colour of the
  burning cue, over a char halo so it holds on the pale floors. Four
  shapes:
  - the **embers**, loose flame dots drifting up off every foe an
    arrow of the fan lit, no ring: Incendiary Arrows;
  - the **kindle**, one upright tongue at the entry over a soft glow:
    Kindle Arrows' rider;
  - the **burst ring**, a flame ring thrown out 3 to 8 u with six
    embers: Ignite Arrows' rider on the struck foe;
  - the **splash**, three embers rising: Ignite Arrows' rider on each
    adjacent foe.
  - Burning Arrow's brand stays ON the shaft (board A); board H's fire is
    OFF it, loose from the arrow.
- **The gas.** A grey-green puff `#a8c4b4` at the foe's near hand, the
  hand that cast, rising and thinning. Soft, no shaft, no spark: board
  B's pin is steel and sharp, the gas is a cloud. Choking Gas only.
- **The cleanse.** A pale steel wipe sweeping down the Ranger's own
  body, shedding three plain steel flecks each side. Antidote Signet
  only, and one cleanse whatever it took.
- **The four heads.** Worn, the four preparations are board E's fletch
  at the quiver slot with a thing on the head: a venom drop off the tip
  (the dipped head, Apply Poison), one tongue off the tip (the kindled
  head, Kindle Arrows), four embers round it (the ember head, Ignite
  Arrows), a puff behind it (the gassed head, Choking Gas). Board E
  changed the head's steel; board H puts a colour on it. The take is
  board E's spark at the grip over the cast bar, the head lit in its
  colour over the last third.
- **The bead and the phial.** Poison Tip Signet is a venom bead in an
  iron collar: gathered at the grip during the cast, worn on the body's
  rim at the bow hand's side, broken off along `facing` at the release,
  and set at the entry when the poison lands. Antidote Signet is an
  iron-outlined phial in the hand, filling pale over the cast and
  emptied at the release.
- **Timing.** The land marks run 500 ms for the poisons, the embers,
  the splash and the gas, 400 ms for the kindle and the burst ring;
  the bead break and the cleanse 250 ms; the release fades 0.15 s. The
  renderer's gold star, its floats and its condition cues are under
  everything and never repainted.

### Beside boards A to G

Board A owns the arrow and the strike; board H draws nothing before the
land. Board B's pin is the interrupt that is an attack skill; Choking
Gas is a cloud at the same hand and never a pin. Board C's rim rule
places the bead, and board G's beak (Scavenger's Focus) and seal
(Archer's Signet) are its neighbours: the bead takes the bow hand's
side, the beak the front, the seal the off-hand side, and all three
clear the quiver slot behind. Board E's eight fletches change the head's
steel; board H's four put a colour on a plain head. The renderer's
poisoned and burning cues are what every mark hands over to: the burst's
green is the bubbles' green, the embers' orange is the flames' orange,
so the hand-over is the colour and no mark outlives its half second.

## The eight

Each skill's row is four panels: the flight or the take, the land or the
worn, the other read, and the end, the payoff or the case that draws
nothing.

### Poison Arrow (elite)

A bow attack, 0 s, the foe poisoned. Board A's elite arrow in flight,
with nothing claiming poison. The land is its own message with `damage`
and `applied` `poison`: board A's strike, and the burst, three venom
drops thrown back along the flight from the entry with the elite's gold
ring at it. After the shaft's half second the renderer's poisoned cue
takes over in the same green. Blocked, missed or dodged: no `applied`,
no burst; board A's glancing arrow and the renderer's guard beat are the
whole look. A foe already poisoned still gets `status-applied`, so the
burst is the message's claim, not a new poison. The poison's length is
never read.

### Incendiary Arrows (elite)

A bow attack, 0 s, one arrow at the target and one at each of up to
two foes nearby, every foe hit set burning: Barrage's volley with fire
on the land (`catalog/ranger.ts`, `area` nearby, `maxTargets` 3, "as
Barrage's volley"). In flight, board C's fan: one fanned smear per foe
with the elite gold hairline, each a `WireProjectile` of its own with
the same `attackSkillId` and `launchedAt`. Each land (`damage`,
`burned`) is its own message with one victim: board A's strike and the
embers, four flame dots round the entry drifting up. No ring: the
landing entries carry no `skill-used`, so `targeted` is false on every
hit and no arrow is the primary, board C's rule. No hot shaft: the
brand is Burning Arrow's. An arrow reached every foe lit; nothing here
is fire spreading. Beside Burning Arrow, both `burned` from one bow:
the brand is ON the shaft, the embers are OFF it, and Incendiary is a
fan of up to three where Burning Arrow is one shot. Beside Barrage the
fan is the same and the land tells them, embers against the push.
Never apart by `burnSeconds`.

### Apply Poison

A 2 s preparation; every foe struck by any weapon is poisoned. Board E's
take with the head lit green; worn, the dipped head at the quiver slot.
The rider is its own message under `ranger.apply-poison` with `applied`
`poison`: the smear, one venom streak from the entry down to a drip,
beside the renderer's star (a plain shot) or board A's strike (an attack
skill). Any weapon fires it: a sword's blow makes the same smear at the
entry it made, and the mark claims no arrow. A reapply still sends
`status-applied`, so every hit is a smear. The end is board E's plain
fade.

### Kindle Arrows

A 2 s preparation; the bow's blows deal fire and more fire. Board E's
take, head lit orange; worn, the kindled head. The rider is its own
message under `ranger.kindle-arrows` with one `damage` on the struck
foe: the kindle, one upright tongue at the entry over a soft glow,
beside the star. Two floats, the blow's and the rider's; the amount is
never read. Cut: the arrow in flight is the plain sprite, and the blow's
own fire type is not on the wire, so nothing claims a hot arrow before
the rider's message says it landed.

### Ignite Arrows

A 2 s preparation; the arrow explodes on the foe and every adjacent foe.
Board E's take, head lit orange; worn, the ember head. The rider is its
own message under `ranger.ignite-arrows` with `damage` on the struck foe
and on each adjacent foe: the struck foe gets the burst ring thrown out
with six embers, each adjacent foe the splash, three embers rising. The
adjacent hits lie past the struck body, so the art declares `hitBounds`.
On a lone foe Kindle's and Ignite's riders read apart by shape: the
tongue stands UP at the entry, the ring goes OUT from it. Neither reads
an amount.

### Choking Gas

A 2 s preparation; the bow's blows interrupt a spell on the foe and
every adjacent foe. Board E's take, head lit grey-green; worn, the
gassed head. The rider is its own message under `ranger.choking-gas`
with `interrupted` on each foe whose spell it cut: the gas, a puff at
the foe's near hand, the hand that cast, rising and thinning. Soft, no
shaft, no spark: not a pin. The renderer's float stays. A foe not
casting a spell gets `interrupt-missed`, which makes no hit today, so
nothing of ours draws: the star and the blow's float are the look. The
damage delta is an amount and is cut.

### Poison Tip Signet

A 1 s self cast; the next attack also poisons. The cast is the take: at
the grip, where the arrowhead sits, a venom bead swelling from a speck
while an iron collar closes onto it over `progress`. Stopped draws
nothing; the release fades it in 0.15 s. Worn, the bead on the body's
rim at the bow hand's side, 0.9 rad off `facing` and slid off the rim's
top: a `skill-effect`, no band, board C's place. The end comes at the
release of the next attack, hit or miss: the bead broken off the rim
along `facing` with two flecks, 250 ms. The arrow then flies plain;
nothing bridges the flight. The payoff comes later, when the arrow
lands: the rider's own message under `ranger.poison-tip-signet` with
`applied` `poison`, the tip, one venom bead in an iron collar at the
entry, beside the star. A miss or block is the end only. A recast
refreshes it and the gather replays.

### Antidote Signet (no attribute)

A 1 s self cast; removes poison, disease, blind and one more condition.
The cast is the take: in the hand an iron-outlined phial filling pale
from the bottom over `progress`. The cleanse is its own message on the
Ranger with `removedIds` non-empty: a pale steel wipe sweeping down the
body inside `bounds`, shedding three steel flecks each side, 250 ms. The
flecks are plain steel: one cleanse whatever it took. With nothing worn
there is no `status-removed`, the strike plays at the caster with every
count 0, and the art draws the press only, the emptied phial at the hand
for the release's 0.15 s. No wipe, no flecks: nothing claims a cleanse.

## Reads apart

- **The six land marks on six foes.** At 1 px/u: drops thrown back, a
  streak down, a bead in a collar, loose dots rising, one tongue up, a
  ring out. Each a silhouette of its own, each in the colour of the cue
  it hands over to.
- **The three poisons on one foe.** Poison Arrow under Apply Poison and
  Poison Tip Signet lands three messages on one tick, all `applied`
  `poison`. They read apart by shape and place, never by length: the
  burst back along the flight, the smear down, the tip at the entry.
  Stacked, no smear of marks; the bubbles that follow are one cue.
- **The two fires on one foe.** Kindle's tongue stands up at the entry,
  Ignite's ring goes out from it. They come in messages under different
  skills; the shapes are what tell them at a glance.
- **Incendiary Arrows from Burning Arrow.** Both `burned` from one bow.
  The brand is on the shaft, its end hot, three tongues at the entry;
  the embers are off it, loose dots rising; and Incendiary is a fan of
  up to three arrows where Burning Arrow is one shot.
- **Incendiary Arrows from Barrage.** The same fan, the same gold, and
  the land tells them: the embers on every strike against the push on
  every strike. Two elites apart only on the land, as Poison Arrow and
  Burning Arrow already are.
- **Incendiary's embers from Ignite's splash.** Both flame dots on a
  foe beside the target. The embers always sit on board A's strike, an
  arrow reached that foe; the splash never does, the explosion did.
- **Choking Gas from board B's interrupts.** Same hand, different
  stuff: the pin is a steel shaft with a spark, the gas a soft cloud
  with neither. The gas also never comes with board A's strike unless
  the blow was an attack skill.
- **The four heads from board E's eight.** Board E's fletches are steel
  shapes on the head (the barb, the notch, the broad head); board H's
  are a colour hung on a plain head. At 1 px/u the colour reads before
  the shape.
- **The bead from the beak and the seal.** Three rim tokens: the bead
  at the bow hand's side, the beak at the front, the seal at the
  off-hand side. The bead is the only one with a colour inside its iron.
- **The cleanse from the renderer's cues.** The wipe moves down and is
  pale steel; the bubbles rise and are green. They never share a colour.

## The stack

A Ranger in Natural Stride's hedge on the band, Troll Unguent's salve on
the brass, the beak, the seal and the bead on the rim, the ember head at
the quiver slot, shooting a foe that is poisoned and burning under the
renderer's bubbles and flames, Poison Arrow's strike and burst over
them. The board's stack panel shows it at 1 px/u: no smear. The rim
tokens stay inside the body's edge, the band and brass outside it, the
fletch behind, and every land mark on the foe. Nothing reaches r+8 over
a body or above the bar line: the gas puff thins before it, the embers
drift and fade below it, the cleanse stays inside `bounds`.

## Floors

- **Heavenly ground `#e8dfc8`**, the risk for the cleanse and the gas:
  the pale wipe holds on the body, never on the floor, and its steel
  flecks sit grey on the stone; the puff's grey-green sits on its dark
  edge. The venom and the embers are the saturated things here and read
  first.
- **Wet sand `#878472`**, the risk for the gas: grey-green on
  grey-brown. It holds on its dark edge and on the body it sits beside,
  never alone on the floor. The venom's dark edge and the embers' char
  halo keep both; the burst's gold ring shows.
- **Training Ground grass `#353926`**, the risk for the venom: green on
  green. The venom is the renderer's bubble green, lighter and yellower
  than any floor, and edged dark; it holds as the cue holds. Embers glow;
  the gas is the pale thing on the dark floor.
- **The hall `#3a3834`**: everything holds; the embers and the venom
  glow, the gas reads as a soft pale puff, the wipe is the brightest
  stroke on the board for a quarter second.

## Reduced motion

The spark take is board E's, at its last-third size with the head lit.
The burst, the embers, the splash and the gas are one frame held
halfway; the kindle and the burst ring at their mid-size; the cleanse
one frame at the body's middle; the bead break held at 7 u out. The
worn heads and the bead do not move anyway. Nothing shakes.

## For the renderer

Checked against `origin/main` dbf9cbe638 on 2026-12-20:
`packages/game-core/src/skills/status.ts`, `statuses/ranger.ts`,
`catalog/ranger.ts`, `effects.ts`, `weapon-attack.ts`,
`match/simulation.ts`, `packages/game-protocol/src/p2p.ts`,
`packages/game-session/src/wire.ts`, and
`apps/web/src/render/combat-feedback.ts`, `skill-signatures.ts`,
`steel-arrows.ts`, `steel-preparations.ts`, `steel-signets.ts`,
`steel-interrupts.ts`, `body-conditions.ts`, `guard-beats.ts`,
`cast-beats.ts`, `status-icons.ts`.

- **The two attacks are board A's `impact` hooks.** Poison Arrow's and
  Incendiary Arrows' lands are their own `cause: "skill"` messages. The
  burst keys on a hit with `applied` containing `poison`; the embers on
  a hit with `burned`. Incendiary is a volley: `#releaseSkill`
  (`simulation.ts`) fires one shot at each victim the skill picked,
  and each lands through `#land` and `#logShot` as an entry of its
  own, one victim, no `area` and no `skill-used`. So each message has
  one hit at its own `at` and `bounds` round that hit covers the
  embers; `targeted` is false on every one, and no ring can single out
  the primary, so none is drawn. Its flight is board C's fan:
  `volleySignature` with `flight: "fan"` in `steel-volleys.ts`, keyed
  on `ranger.incendiary-arrows` beside Barrage's, with this board's
  land in place of the push. The gold ring stays Poison Arrow's.
- **The four preparations are `onBody` plus a rider `impact`.** Each
  is one `apply-status` on the caster whose status id is the skill's
  slug, so `onBodyOf` maps the worn head to its skill as board E's
  fletches are mapped, at `SLOT_BACK` (`steel-preparations.ts:71`). The
  rider is its own message under the preparation's `skillId`
  (`statuses/ranger.ts:239`, `:262`, `:285`, `:804`), pushed only when
  it has events (`fired.push`, `weapon-attack.ts:1048`). So the smear,
  the kindle, the burst ring and the gas are `impact` hooks under the
  preparation's own skill id, keyed on `applied`, `damage`,
  `damage` and `interrupted` respectively. None reads the arrow: a
  sword's blow under Apply Poison fires the same message.
- **Ignite Arrows declares `hitBounds`.** Its splash hits are adjacent
  foes past the struck body's `bounds`, so the art gives `hitBounds(at)`
  (`skill-signatures.ts:459`, culled at `:739`). Choking Gas's splash
  likewise, since an adjacent foe's `interrupted` is a hit of its own.
- **Kindle Arrows' fire arrow is cut.** The wire `damage` event
  (`wire.ts:358`) carries no damage type, so the blow's own fire is not
  tellable. The kindle draws only from the rider's `damage`.
- **Choking Gas plays only on `interrupted`.** `interrupted` and
  `attack-interrupted` make a hit (`combat-feedback.ts:405`);
  `interrupt-missed` (`effects.ts:264`, on the wire `wire.ts:449`) makes
  none. A foe not casting a spell gets no gas today. The same
  `interrupt-missed` starts the renderer's guard beat only when the foe
  also paid `energy-loss` in that message (`guard-beats.ts:44-49`), a
  mantra holding the spell; so the gas is never doubled with a guard
  beat it did not earn, and the guard beat is not the gas's tell. The
  board recommends this cut. If the slice wants the gas on every struck
  foe, that is a client-only `missedInterrupt` tally in `hitOf` from
  the existing wire event, no wire field, one line as `removalHits` was:
  the developer's card on slice H2, not this study's.
- **Poison Tip Signet is `cast` plus `onBody` on the rim, and its end
  is the `end` beat.** The cast hook draws the gather at
  `CastFrame.hand` with `progress`, nothing for `stopped`, the 0.15 s
  `released` fade. The bead is a `skill-effect`: no band, no brass; the
  rim rule `RIM_IN` 4.5 to `RIM_OUT` 0.5 with the top kept free
  (`steel-signets.ts:68-69`). The token ends at the release of the next
  attack (`bearerAttacked`, `weapon-attack.ts:1185`, `spendAttack`
  `:1198`, `status.ts:4569`): in a plain shot's `cause: "weapon"`
  message, so `endedBySwing` (`skill-signatures.ts:578`), or in an
  attack skill's message, so `spentBy` (`:572`). Either sets `spentOf`
  (`steel-signets.ts:413`), and the break plays along `facing` as board
  C's charges do. The run-out at 60 s sets neither and is the plain
  fade. The poison comes later as its own rider message under
  `ranger.poison-tip-signet` (`statuses/ranger.ts:604`), an `impact`
  hook keyed on `applied` `poison`, the tip. Nothing bridges the
  flight: `WireProjectile` (`p2p.ts`) carries only `attackSkillId`.
- **Antidote Signet is `cast` plus an `impact` with `removalHits`.** Its
  message is `onCaster` (`combat-feedback.ts:498`) with
  `status-removed` events on the Ranger; `removalHits`
  (`skill-signatures.ts:490`) makes the Ranger a hit with `removedIds`
  (`:314`). The wipe keys on `removedIds.length > 0`. With none worn
  the strike plays at the caster with every count 0 (`playsAtCaster`,
  `combat-feedback.ts:214`) and the hook draws nothing; the emptied
  phial is the cast hook's `released` frame. The wipe is inside the
  Ranger's own `bounds`, so no `casterBounds`.
- **No `casterBounds` anywhere on the board.** No fletch flares when
  its rider fires; the rider plays on the foe. Every mark drawn at the
  Ranger is a cast or `onBody` beat inside its own `bounds`.
- **The condition cues are not repainted.** The poisoned and burning
  discs (`body-conditions.ts:25`, `:37-39`) take over when the land
  mark's half second runs out. The marks share their colours so the
  hand-over reads as one thing; nothing of ours lasts as long as the
  status.
- **Guard beats and floats stay.** A blocked, missed or dodged shot
  under any of the eight sends no `applied`, `burned`, `damage` from a
  rider or `interrupted`, so none of the eight marks draws; the
  renderer's guard beat and board A's glancing arrow are the look, plus
  Poison Tip Signet's end. Every float is the renderer's; the rider's
  own float sits beside the blow's.
- **One fletch at a time.** `preparation` is exclusive
  (`EXCLUSIVE_CATEGORIES`, `status.ts:97`); the next preparation ends
  the worn one into board E's fade. Nothing else ends a preparation
  early but a Barrage or Volley release, which board E already draws.
- **The bar line.** Nothing reaches r+8 over a body nor above the
  health bar (`OVER_HEAD` 6 u over `tall`, `steel-arrows.ts:80`,
  `:315`). Every land mark hangs off the entry, which is on the body's
  near edge, level with its centre for a level shot: the embers drift
  to 8.4 u above it and fade as they go, the burst ring and its embers
  reach 9.6 u out, the gas puff at the near hand (r+1) grows to 4.4 u
  and rises 2.5 u, thinning. All under the body's own r+8 unless the
  shot comes from straight above, where the renderer's star is there
  too.
- **No amount, no heuristic.** No look reads the poison's or burn's
  length, the fire damage, the damage delta or the count of foes. No
  client timer decides a payoff: every mark is one message's hit.

### Slice cut

- **H1, the attacks and the signets:** Poison Arrow, Incendiary Arrows,
  Poison Tip Signet, Antidote Signet. Four `impact` hooks (the burst,
  the embers, the tip, the cleanse with `removalHits`), two `cast`
  hooks (the gather, the phial), one rim `onBody` token with its
  `spentOf` break. No gap.
- **H2, the four preparations:** Apply Poison, Kindle Arrows, Ignite
  Arrows, Choking Gas. Four `onBody` heads on board E's fletch, four
  rider `impact` hooks (the smear, the kindle, the burst ring with
  `hitBounds`, the gas with `hitBounds`). The one developer-card gap,
  the `interrupt-missed` tally, belongs here if the architect wants the
  gas on a foe that was not casting.

## Out of scope

Boards A to G and their slices (issues 5464, 5472, 5474, 5488, 5491,
5499, 5500, 5506, 5508, 5516, 5517, 5519, 5532, 5533, 5542, 5557 and
5558), Burning Arrow included. Traps (board I); the rituals and
Infuriating Heat (boards J, K and L); Beast Mastery, Poisonous Bite and
pets; the renderer's condition cues, projectile sprite, cast glow, guard
beats and floats; sound; mechanics; game code.

## Open points for the architect

- **Choking Gas on a silent foe:** the gas plays only on `interrupted`
  (recommended, honest with the data on main), or the slice's developer
  adds a client-only `missedInterrupt` tally from the existing
  `interrupt-missed` wire event. Never both, and never doubled with the
  guard beat, which only a mantra's `energy-loss` earns.
- **One cleanse:** Antidote Signet's wipe tells poison from disease from
  blind, or not. The board recommends not: the count and the mix are
  amounts of what was worn, and the plain steel flecks claim nothing.
- **Poison Tip Signet's end:** board C's charge broken off along
  `facing` at the release (drawn), with nothing bridging the flight and
  the poison arriving later as its own message. The alternative, holding
  the bead until the land, would need a client timer and is not offered.
- **Incendiary's flight:** board C's fan keyed on its id, the tines
  saying "one of a spread" (recommended, and what the catalog says it
  is), or board A's elite smear three times from one bow. Either way
  no land is the primary.
- **The slice cut:** H1 the attacks and the signets, H2 the preparations
  with the tally gap, as above.
