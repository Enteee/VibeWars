# The ground rituals: signature study (Ranger slice, board J)

Part of #5273. Board J of the Ranger's line: the ten Wilderness Survival
nature rituals that change the land round a spirit. Frozen Soil, Muddy
Terrain, Quicksand, Brambles, Conflagration, Greater Conflagration,
Winter, Tranquility, Nature's Renewal and Equinox. The board is
[`5273-steel-rituals-study.png`](5273-steel-rituals-study.png), drawn
by `scripts/assets/5273-steel-rituals-study.mjs` from
`scripts/assets/steel-ritual-vocab.mjs`. That vocabulary stacks on board
I's `steel-trap-vocab.mjs` and through it on board H's venom kit, board
G's wild kit, board F's footwork, board E's preparation kit, board C's
rim rule and board A's arrow, strike and bar line, down to
`steel-study-vocab.mjs`. Boards K and L stack on this one. The doc is
the reasoning and the renderer notes.

The board takes boards A to I whole: the strike and the bar line
([`5273-steel-arrows-study.md`](5273-steel-arrows-study.md)), the pin
([`5273-steel-interrupts-study.md`](5273-steel-interrupts-study.md)),
the fan ([`5273-steel-volleys-study.md`](5273-steel-volleys-study.md)),
the plain arrow that pays
([`5273-steel-payoffs-study.md`](5273-steel-payoffs-study.md)), the
fletch and the spark take
([`5273-steel-preparations-study.md`](5273-steel-preparations-study.md)),
the vane on the band
([`5273-steel-footwork-study.md`](5273-steel-footwork-study.md)), the
wild on the Ranger
([`5273-steel-wild-study.md`](5273-steel-wild-study.md)), the venom,
the ember and the gas
([`5273-steel-venoms-study.md`](5273-steel-venoms-study.md)) and the
laid thing and the spring
([`5273-steel-traps-study.md`](5273-steel-traps-study.md)). For a
spirit body it reads the Ritualist's binding study
([`5273-spirit-bindings-study.md`](5273-spirit-bindings-study.md)) as
the house rules, and for ground the Elementalist's area and ward
studies ([`5273-fire-areas-study.md`](5273-fire-areas-study.md),
[`5273-earth-wards-study.md`](5273-earth-wards-study.md)); it imports
the spirit kit only for the binding ghost in the reads-apart row. It
adds **one idea across all ten: the Ranger plants a stag, and the
ground round it turns.** The stag is the renderer's; what the ritual
owns is the cast, the patch of changed land at the stag's feet, the
token in its halo that names the ritual, the two ends, and two payoffs.
It is neutral land: the Ranger's own team wears it as the foe does, and
nothing in it is hidden. Only Quicksand and Brambles ever send a
message of their own; the other eight are the cast, the body and the
worn status, and their look is the standing stag and its patch.

Numbers are rank 12 in `packages/game-core/src/skills/catalog/ranger.ts`
(`:3307`, `:3358`, `:3831`, `:4102`, `:3409`, `:4257`, `:3512`, `:4154`,
`:6407`, `:6461`, in the table's order) and `statuses/ranger.ts`
(`:368`, `:373`, `:428`, `:482`, `:379`, `:528`, `:399`, `:498`, `:865`,
`:889`). Every one is a 2 s cast on self, one summon of
`kind: "spirit"`, `look: "nature-spirit"`, idle, `onDeath: "vanish"`,
with an aura on everyone in `RANGE_NATURE_RITUAL` (1190 units), level 8
and 164 Health (`spiritBody`, `shared.ts`):

| Skill                         | Cost, recharge | Life  | The aura                                              |
| ----------------------------- | -------------- | ----- | ----------------------------------------------------- |
| Frozen Soil                   | 10, 30 s       | 150 s | nobody in reach can be resurrected                    |
| Muddy Terrain                 | 5, 30 s        | 150 s | move at 0.9, no speed boost takes                     |
| Quicksand (elite)             | 10, 30 s       | 150 s | per skill or attack by a bearer: 1 Energy lost        |
| Brambles                      | 10, 60 s       | 198 s | per bearer knocked down: 5 damage and bleeding, 17 s  |
| Conflagration                 | 5, 60 s        | 198 s | bow attacks deal fire                                 |
| Greater Conflagration (elite) | 5, 15 s        | 198 s | all physical damage dealt is fire                     |
| Winter                        | 5, 60 s        | 198 s | elemental damage taken is cold                        |
| Tranquility                   | 15, 60 s       | 99 s  | bearers' enchantments last 0.74 as long               |
| Nature's Renewal              | 5, 60 s        | 198 s | enchantment and hex casts 1.7 as long, upkeep doubled |
| Equinox (elite)               | 10, 15 s       | 198 s | overcast costs 10 more                                |

## Family language

- **The stag.** The renderer's, untouched: the gold animal with the halo
  ring behind its head (#4430), its health bar, and its solid green
  reach ring (`arena-scene.ts`, `SPIRIT_RING_ALPHA` 0.18, 0.45 in
  focus). The kit draws it only to stand things beside; nothing of
  board J redraws it, recolours it or rims it. The stag is 44 u from
  hoof to halo top at the kit's proportions, the halo centre 34.2 u up
  and 12.6 u across from the feet, radius 8.1 u, under the bar.
- **The land patch.** One small flat shape per ritual at the stag's
  feet, 14 to 18 u across (footprint radii 7 to 10.2 u), lit from the
  north-west with a short shadow to the south-east, as
  `docs/art/visual-style.md` asks of anything on the ground, and still:
  - the **rime**, a faceted grey-blue crust, its north-west facets lit,
    three dark cracks from a point north-east of centre: Frozen Soil;
  - the **mud**, a dark wet disc with three hoofprints sunk in it:
    Muddy Terrain;
  - the **sand**, pale and dry, one groove spiralling in, gold-rimmed
    for the elite: Quicksand;
  - the **thorns**, a hedge of six short canes in a ring with the floor
    showing between them: Brambles;
  - the **embers**, seven embers round an ash disc: Conflagration;
  - the **greater embers**, a wider ash disc, nine embers round five
    white-hot ones, gold-rimmed: Greater Conflagration, the elite;
  - the **frost**, a soft white drift with one star of frost lying on
    it: Winter;
  - the **still water**, a dark pool with one ripple and no more:
    Tranquility;
  - the **sprouts**, three seedlings standing off a turf disc: Nature's
    Renewal;
  - the **balance**, a disc split day west and night east under a gold
    rim: Equinox, the elite.
- **The token in the halo.** The same ten in small, 7 u, on the ink
  disc the renderer already draws inside the halo behind the stag's
  head, under its bar. Keyed on the body's `creatureSkillId`, never its
  `name`. It is the one thing that tells two stags apart at a glance,
  and the eye reads the halo and the patch up close as one word.
- **The planting**, the 2 s cast: the Ranger's near hand goes to the
  ground, a gold ring (the stag's gold) opens on the floor just past the
  rim at the feet, r 2 to 9 u over progress, four seed-ticks rising off
  it, and the ritual's token sinks from the hand into it. Released: the
  ring snaps shut to a point in 0.15 s. Stopped: it fades. The message
  after carries `skill-used` on the Ranger and nothing else, so the
  impact draws nothing on it.
- **The arrival**, 400 ms, at the renderer's first sight of a new
  `nature-spirit` body: the patch opens from its centre under the
  stag's feet inside a gold ring widening 6 to 22 u and fading, four
  motes rising. No event announces the summon; the arrival is a state
  read and is never paired with the cast by time. Since #5585 the stag
  lands 24 u beside the Ranger, on the side away from the target, so
  the two do not share feet. The spirit-up sound already plays.
- **The ends.** Two, as the binding study's wind. The _plain end_, on an
  expiry or a replacement, when nothing is sent and the body is simply
  gone next snapshot: the patch closes to its centre in 400 ms at the
  last seen spot. The _killed end_, on `death` in the killer's message:
  the patch cracks along three seams and six clods are thrown flat to
  r+8, fading, 500 ms. The stag's own death pose is the renderer's.
- **The two payoffs**, at the hit only. _Brambles' thorns_, 500 ms, on
  the message under `ranger.brambles` with `damage` and `applied`
  `bleeding` on a knocked body: five canes rise round the lying pose's
  far rim, never over it, inside r+8, and board H's two drops fall off
  the near rim. _Quicksand's sink_, 300 ms, on each message under
  `ranger.quicksand` with `energyLost` on the bearer: an 8 u sand whorl
  at the bearer's feet and one Energy mote going down it, beside the
  renderer's float. Both play on friend and foe alike.
- **Gold is the stag's.** `#ffd96b`, light `#fff8dc`, the renderer's
  stag colour; the planting ring, the arrival ring and the three elite
  rims use it and nothing else does. Each patch has its own earth: rime
  `#b9dcea` with crack `#223c4a`, mud `#4a3420` with wet `#8d8372`,
  sand `#c9ae7a` with dark `#876f44`, cane `#4b6a2c` with thorn
  `#d8d2b8`, ash `#2c2622` under board H's flame, snow `#edf5fd` with
  shade `#9dbfdc`, still `#1b3645` with mirror `#d6ecf6`, turf
  `#3a5428` with sprout `#6fbf44`, day `#e9e2c9` and night `#1f1b26`.
  The cues keep their own: the bleed drop `#ff7b72`, Energy `#79c0ff`.
- **Nothing fills the reach.** 1190 u is wider than any view. The
  renderer's ring is the only mark of the edge; the patch stays at the
  stag's feet, a body's width across, and bodies in reach wear no mark.

### Beside boards A to I

Board A owns the arrow and the strike; an archer in a Conflagration
shoots board A's arrow, unchanged. Board B's pin and board E's take are
at the hands with a weapon; the planting is a hand at the ground with a
token, and the only board J art on the Ranger. Boards F and G mark the
band and the rim; nothing of board J stays on the Ranger once the stag
stands. Board H's venom, ember and gas ride the arrow and mark the
body; board J's embers lie on the ground under a stag and never on a
hit. Board I's laid things are iron, clay and rope, seen by one team,
that spring once and are gone; board J's patches are earth, seen by
both, that stay as long as the stag does, and Brambles' canes rise
round a fallen body where board I's coil snaps at a trap. The
Ritualist's binding spirit (its board A) is a green-grey ghost on
stakes and chains on a patch of changed ground; the stag is a gold
animal on earth. Their rings are both the renderer's green. The
Elementalist's wards and areas own their whole floor; a ritual is one
small patch and a halo token, and the land between stays the floor.

## The ten

Each skill's row is four panels: the planting, the arrival, the
standing stag with its patch as both sides see it, and the payoff, the
end or the other read.

### Frozen Soil

The rime. Nothing marks the rule: `preventsResurrection` is read when a
Monk tries, and the refusal is the refuser's own
`reject(cannot-resurrect)`, never a combat message, so nobody else sees
a thing. The fourth panel draws exactly that: the Monk's spark, the
corpse, the stag, and no mark, as the rule says. The rime is the only
word for it, and it was already standing there.

### Muddy Terrain

The mud, three hoofprints sunk in it. The slowing is only in positions
and is never read off movement (a client timing heuristic): no dust, no
drag mark on the bodies. Its fourth panel is the killed end: a foe's
arrow (board A's stuck shaft), `death` in the killer's message, the mud
cracked along three seams and six clods thrown flat to r+8.

### Quicksand (elite)

The sand, gold-rimmed, one groove spiralling in. The payoff is the
sink, on each message under `ranger.quicksand` whose source is the
stag, with `energyLost` on the bearer: a foe casting, an ally swinging,
both. An attack skill is two messages, so two sinks. It fires often and
is tiny and brief on purpose. Never the amount, and nothing plays at 0
Energy: no message is sent. No thread from the stag to the bearer: the
stag can be a screen away and `casterBounds` is not asked for.

### Brambles

The thorns, six canes in a ring. The payoff is the thorns on the
knocked body, on the message under `ranger.brambles` with `damage` and
`applied` `bleeding`, the stag its source, no `area`. A knockdown on a
body already down fires nothing (`nature-rituals-2.test.ts`): the foe
lies there with the renderer's bleed drops from the first hit and the
thorns are gone. The thorns key on the hit, never on the bleed worn.
The pose is the renderer's; the canes are the only thing Brambles adds.

### Conflagration

The embers, seven round an ash disc. An archer in reach shoots board
A's strike, the stuck shaft and the float, unchanged: the damage type
is not on the wire (`amount` and `crit` only), so a fire tint on the
hit is cut. Recolouring the arrow because the archer wears
`conflagration` would join an aura that lags a step to a hit: also cut,
named as a gap only.

### Greater Conflagration (elite)

The greater embers, nine round five white-hot, gold-rimmed. Its fourth
panel is both teams' stags side by side, each with its patch, each
rimmed in its team's colour by the renderer. A body in reach of both
wears the status once, named for the first stag: nothing on the body
says which, and nothing needs to. A foe's same ritual never ends the
Ranger's.

### Winter

The frost, a drift with one star lying on it. The damage type is not on
the wire either: an Elementalist's bolt hits as ever. Its fourth panel
is the replaced end: a second Winter by the same team in reach ends the
first as an expiry, nothing sent. The old patch closes to its centre
while the new one arrives beside the Ranger. The two are not paired:
the old leaves because its body is gone next snapshot, the new arrives
because it is first seen.

### Tranquility

The still water, a dark pool with one ripple. A shorter enchantment is
a smaller `durationSeconds` on the enchantment, an amount, never drawn.
Its fourth panel is the reach at 0.1 px/u: 1190 u is wider than the
whole view, the renderer's ring is the only mark of the edge, and the
patch at the stag's feet is a dot.

### Nature's Renewal

The sprouts, three seedlings off a turf disc. The longer cast is the
cast bar's own, the doubled upkeep an amount on the bar. Its fourth
panel is the reduced-motion row: the arrival still and the end still.

### Equinox (elite)

The balance, day west and night east under a gold rim. Overcast is an
amount on the bar, never drawn. Its fourth panel is the foe's view: the
same stag, the same patch, the same token, the Ranger's team ring as
the foe reads it. The ritual is neutral and nothing in it is hidden.

## Reads apart

- **The ten patches.** At 1 px/u: a faceted crust, a dark printed disc,
  a pale grooved disc under gold, a ring of canes, embers on ash, more
  embers under gold, a white drift, a dark pool, three sprouts, a split
  disc. Each its own silhouette before its colour, and each repeated in
  small in the halo.
- **The grip three.** The rime is faceted and cracked, the mud dark and
  printed, the sand pale and grooved under gold. Three different
  values on any floor.
- **The cold two.** The rime is a hard crust: grey-blue, facets, dark
  cracks. The frost is a soft drift: white, a star. Neither is the
  Elementalist's ice shard (a standing point) or water (a pool with
  rings that move).
- **The fire two, and board H.** Conflagration's seven embers on ash
  against Greater Conflagration's nine round five white-hot under gold;
  neither is board H's ember, which is a flame on a standing body and
  never on the ground.
- **The casting three.** The still water is dark and ringed, the sprouts
  stand, the balance is split; none is a ward ring.
- **Brambles' thorns** rise round a body lying down, green canes.
  Board I's coil is iron lying flat at a trap that springs; board H's
  bleed is two drops and sits on a standing body. The thorns are the
  only board J art that touches a body, and only a fallen one.
- **The stag against the binding ghost.** The ghost is a green-grey
  human on stakes and chains and changes no ground; the stag is a gold
  animal on a patch of changed ground. Their rings are the renderer's
  green in both; the token in the halo and the patch tell the stag's
  ritual, the stance and the mark the ghost's.
- **A ritual in a fight at game zoom.** The stag is the tallest thing on
  the floor; its halo token is the one word for its ritual; the patch is
  16 px. The fight panel shows a Quicksand stag, the Ranger shooting
  board A's strike and the foe caster paying the sink at their feet.

## The stack

A body may wear several ritual statuses from several stags: the
statuses differ by id and each is worn. One status from two stags of
the same skill is worn once, named for the first stag
(`simulation.ts`, `#projectAuras`). The board's stack panel shows a
Ranger's Brambles and a foe's Muddy Terrain stags 56 u apart: each
keeps its own patch and token and the renderer rims each in its team's
colour; the patches never merge and no mark on the body counts rituals,
because both teams' bodies wear both statuses and none of that is
drawn. A foe's same ritual lives on beside the Ranger's. Patches of two
stags planted close can overlap on the floor; each keeps its shadow and
rim and the later-drawn one sits on top by feet y, as the stags do.

## Floors

- **Heavenly marble `#e8dfc8`**, the brightest floor, the risk for the
  sand and the frost, both pale. The sand is the one at risk: it keeps
  its dark spiral groove, its south-east shadow and, for the elite, the
  gold rim, so it sits on the stone. The frost keeps its shade and its
  star. The stag is gold on cream and is the renderer's concern (#4428),
  not this board's.
- **The Frozen snow `#dfe9f1`** (the pale blue): the rime and the frost
  are a shade off pink and live on their dark cracks and needles, their
  shade and their star. The still water and the mud are the darkest
  things on it and read on anything.
- **The Isle's wet sand `#c7b48c`**: the sand patch is the one at risk
  on a pale brown floor too, and its gold rim and dark spiral carry it.
  The frost's blue shade does the same for Winter.
- **The Hall `#9a9fa3`** (grey stone): every patch reads on value; the
  embers and the sprouts are the loud things.
- **The Training Ground**, the darkest floor: the mud and the still
  water are the two things darker than it. Both keep a lit north-west
  rim and a wet highlight, as `dark-decals-on-dark-floors` asks, so they
  do not vanish; the thorns' canes and the sink's whorl keep a pale edge
  for the same reason.

Every patch keeps its lit north-west rim and its shadow, its ink disc
holds the token in the halo on any floor, and the thorns and the sink
are the two things that ever leave the stag's feet, both at a body.

## Reduced motion

The arrival is one still: the patch full, the gold ring at its middle
width, the motes at mid climb. The end is one still: the patch at half,
the clods of a killed end lying at their far spots. The patch never
animates in the standing state anyway, and the stag's bob is already 0
(#4428). Brambles' thorns and Quicksand's sink are one held frame each,
the canes standing and the mote halfway down the whorl. The planting is
a still at the cast's middle: the hand down, the ring at r 5.5, the
token halfway. Nothing shakes, nothing loops.

## For the renderer

Checked against `origin/main` 4b3290ca7c on 2026-12-21:
`packages/game-core/src/skills/catalog/ranger.ts`, `statuses/ranger.ts`,
`triggers.ts`, `match/simulation.ts`, `packages/game-session/src/wire.ts`,
`match-host.ts`, `packages/game-protocol/src/p2p.ts`,
`apps/web/src/match-view.ts`, and `apps/web/src/render/combat-feedback.ts`,
`skill-signatures.ts`, `arena-scene.ts`, `spirit-bindings.ts`,
`creature-shape.ts`, `steel-arrows.ts`, `signatures/ranger.ts`.

- **The ten are signed nowhere yet.** None is in `signatures/ranger.ts`.
- **Which ritual is which.** All ten bodies share `look: "nature-spirit"`
  and one stag figure. The skill id is on the wire creature since #5511
  (`skillId`, `wire.ts:765`), and the client renames it
  `creatureSkillId` (`match-view.ts:747`, `arena-snapshot.ts:154`): the
  one key for the patch and the token. Never the body's `name`.
- **The cast message** is `skill-used` on the Ranger and nothing else
  (`onCaster`, `combat-feedback.ts:498`; `playsAtCaster` `:214-221`), so an `impact` art
  on a ritual skill plays at the Ranger. On Brambles and Quicksand the
  same art also plays on every payoff message. The art tells them apart
  by `onCaster` with no hits (the cast) against hits with no
  `skill-used` (a trigger message, whose source is the stag,
  `triggers.ts:31-33`, `:647`: a trigger is credited to whoever applied
  the status).
  The impact draws nothing on the cast; the planting is the `cast` hook.
- **The arrival and the end are not drawn for a nature spirit today.**
  `spiritChanges` and `observeSpirits` compare the look to
  `BINDING_LOOK` only (`spirit-bindings.ts:394-402`, `arena-scene.ts:4425-4445`),
  and `spiritDeathsOf` the same (`combat-feedback.ts:302-307`). The summon sends no
  event: the arrival is the renderer's first sight of a new
  `nature-spirit` body, not on the scene's first snapshot, as the
  binding study's. Widening those three reads to the nature-spirit
  look is client code (`apps/web`, no wire change) and part of the
  developer's card on J1, with the standing hook below. Until it
  ships, J1 is the planting and the two payoffs, which need none of it.
- **The spawn spot.** #5585 walks the stag 24 u beside the Ranger
  (`#spiritSpawn`, `simulation.ts:2788`, chosen at `:6388`; the gap is
  the player's radius 14 plus the creature's 10, `ruleset.ts:142-143`),
  on the side away from the target when that ground is free and in
  sight, else the other side, else the Ranger's own spot. So the patch
  sits under the Ranger only with a wall on both sides, and then the
  stag stands over the Ranger by feet y and the token still names it.
  No card.
- **The standing look has no hook on main.** `groundAura` is read only
  for a `RenderableGroundEffect` (`signatureFrameOf`,
  `arena-scene.ts:7075`), with the effect's own radius, `endsAt` and
  `durationSeconds`; a spirit body is not a ground effect, and its
  `auraRadius` is the 1190 reach. Standing spirit art is drawn only for
  `creatureLook === BINDING_LOOK`, by the fixed `paintSpiritGround` and
  `paintSpiritMark` (`arena-scene.ts:4506-4525`), not by a per-skill
  signature. So the patch and the token need client plumbing of their
  own: a spirit-body hook on the signature, keyed on `creatureSkillId`,
  that draws on the body's `position` and `layer`, on its deck as the
  ring is (`drawSpiritRings`, `arena-scene.ts:7131-7139`), under the
  body by feet y, with the token on the halo's ink disc; and the
  nature-spirit look admitted to that loop. The hook reads the
  snapshot and needs no frame field that is not on main: it is client
  code (`apps/web`, no wire change), on the developer's card on J1
  with the arrival and the end. J2 depends on that card.
- **The reach is 1190** and the ring is the renderer's
  (`SPIRIT_RING_ALPHA`, `arena-snapshot.ts:1082`; `isSpiritLook` gives a
  nature spirit its ring). Nothing fills it; nothing is drawn at the
  edge. A fill or a tint that size would cover the arena and lie about
  the floor.
- **The aura walk.** Bodies in reach wear the status in the snapshot
  (no event: `#projectAuras` logs no `status-applied`), but
  `ownStatusesOf` (`skill-signatures.ts:786-810`) walks `effects`,
  `maintain-status`, `caster-gains-status` and a ground effect's aura,
  not `summon.creature.aura`, so no `onBody` look maps to a ritual
  status today. Not asked for by this board: the standing stag with its
  patch is the whole look, and a worn under-foot mark on every body in
  reach would put ten marks on a team fight. If a later board wants it,
  it is the walk's own card, as the Ritualist's board C said.
- **Conflagration, Greater Conflagration and Winter.** The damage type
  is not on the wire: a hit keeps `amount` and `crit` only
  (`wire.ts:363-364`). A fire or cold tint on a hit is cut. Recolouring an
  archer's arrow because the archer wears `conflagration` is a state
  read, not a timing join, but it joins an aura that lags a step
  (`simulation.ts`, `#projectAuras` runs after the tick's hits) to a
  hit; cut, and named as a gap only. The auras' look is the standing.
- **Tranquility, Nature's Renewal, Equinox, Frozen Soil, Muddy
  Terrain:** nothing on any message; their look is the standing only,
  as the binding study's Soothing. The resurrection refusal is the
  refuser's own `reject(cannot-resurrect)`, not a combat message. The
  slowing is positions only. The longer cast is the cast bar's. The
  overcast surcharge (`overcastSurcharge`, read at `simulation.ts:6116`)
  is an amount on the bar.
- **Brambles.** One message per knocked body, the spirit as source, no
  `area`; `ImpactFrame.at` is the first body's feet
  (`skill-signatures.ts:365-367`). A
  knockdown on a body already down fires nothing
  (`nature-rituals-2.test.ts`). The thorns key on the hit with `applied`
  `bleeding`, never on the bleed worn. Foe and ally alike. The knockdown
  is another message and is never joined. The canes rise round the
  lying pose's far rim and stay inside r+8 and below the bar line.
- **Quicksand.** A message for every skill and every swing in reach,
  both teams, so it fires often; the sink is tiny and brief. It keys on
  `energyLost` (the art sets `energyLossHits`), never the amount, and
  nothing plays at 0 Energy (no message). Two messages on an attack
  skill, two sinks.
- **No thread from the stag to the hit** on Brambles or Quicksand. It
  would need `casterBounds` (#5403, `skill-signatures.ts:443`), and the
  stag can be 1190 u away: the payoff plays at the hit only.
- **The departure.** Expiry sends nothing; the body is gone next
  snapshot. A killed stag sends `death` in its killer's message. A new
  ritual of the same skill by the same team ends the old one in reach as
  an expiry (`#summon`, `simulation.ts:2713-2741`, `#leaving`), nothing
  sent; a foe's same
  ritual lives on. Two ends: plain at the last seen spot, cracked on
  `death`. Both wait on the developer's card above.
- **The stack.** A body may wear several ritual statuses from several
  stags, but one status from two stags is worn once, named for the
  first (`#projectAuras`, `simulation.ts:3523`, `:3595-3602`). Nothing on
  the body says
  which, and nothing of ours reads it.
- **Floors.** The aura reaches only its own floor (`sharesFloor`,
  `simulation.ts:3598`); the patch lies on the stag's layer, drawn on its
  deck as the ring is.
- **Reduced motion.** The arrival is a still, the patch never animates,
  the stag's bob is already 0 (#4428), Brambles and Quicksand are one
  held frame.
- **Amounts never drive a look.** No spirit lifetime or remaining time,
  no damage or Energy amount, no count of bodies in reach, no count of
  payments. Nothing on this board reads one.
- **Nothing reaches r+8 over a body, nor above the bar line**
  (`steel-arrows.ts` `OVER_HEAD`): the token sits under the stag's own
  bar inside the halo; the thorns stay inside r+8 of a body lying down;
  the sink is 8 u at the feet.

### Slice cut

- **J1, the ground that grips:** Frozen Soil, Muddy Terrain, Quicksand,
  Brambles, Tranquility. Five `cast` hooks (the planting with its
  token), five standing patches on the spirit body with the halo
  token keyed on `creatureSkillId`, and two `impact` payoffs keyed on
  `applied` `bleeding` (Brambles) and `energyLost` (Quicksand), each
  telling the cast message apart by `onCaster` with no hits. The one
  developer card belongs here, client code only (`apps/web`, no wire
  change): the spirit-body signature hook keyed on `creatureSkillId`,
  with the nature-spirit look admitted to the standing-spirit loop,
  without which the patch and the token have nowhere to draw; and the
  nature-spirit arrival and end in the scene (`spiritChanges`,
  `observeSpirits`, `spiritDeathsOf` read only the binding look),
  without which the arrival ring and the two ends do not play. Only
  the planting and the payoffs ship without it.
- **J2, the elements and seasons:** Conflagration, Greater
  Conflagration, Winter, Nature's Renewal, Equinox. Five `cast` hooks
  and five standing patches with their tokens on J1's spirit-body
  hook; no payoff. Nothing on any hit, by the rules above. J2 depends
  on J1's developer card: the patches, the tokens, the arrival and the
  ends all draw through it.

## Out of scope

Boards A to I and their slices (issues 5464, 5472, 5474, 5488, 5491,
5499, 5500, 5506, 5508, 5516, 5517, 5519, 5532, 5533, 5542, 5557, 5558,
5560, 5567, 5568, 5576, 5582 and 5583). Board K, the air and body
rituals (Winnowing, Quickening Zephyr, Roaring Winds, Favorable Winds,
Infuriating Heat, Famine, Pestilence), and board L (Toxicity and
Lacerate among them); Beast Mastery and pets
(boards M to P); the renderer's stag, halo, health bar, reach ring,
lying pose, condition cues, floats and spirit sounds; the aura walk;
sound; mechanics; game code.

## Open points for the architect

- **The J/K split:** confirmed as the issue has it. Ground here: soil,
  mud, sand, thorns, fire, frost, stillness, growth, balance. K takes
  the winds and the body.
- **The aura walk:** not wanted for board J, as recommended. The
  standing stag with its patch and token is the whole look.
- **The developer's card on J1:** the spirit-body signature hook for
  the patch and the token, and the nature-spirit arrival and end, as
  recommended; client code only (`apps/web`, no wire change), and J2
  depends on it. The stag's spawn on the Ranger is already fixed by
  issue #5585 (24 u beside the caster), so no sim card is raised.
- **Conflagration, Greater Conflagration and Winter:** any hit tint is
  cut, as recommended; no arrow recolour from the worn status either.
- **The impact on the cast message:** draws nothing, as recommended.
  The planting is the `cast` hook's.
- **One note on the board:** the issue's table lists the stag as landing
  on the Ranger's feet; main has moved since (#5585), and the board
  draws it 24 u beside the Ranger throughout.
