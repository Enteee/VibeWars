# The traps: signature study (Ranger slice, board I)

Part of #5273. Board I of the Ranger's line: the ten `type: "trap"`
skills. Eight are Wilderness Survival's true traps, Barbed Trap, Flame
Trap, Dust Trap, Spike Trap, Tripwire, Smoke Trap, Snare and Piercing
Trap; one is Beast Mastery's, Viper's Nest; and one, Healing Spring, is
a trap by type only, a pulse area from the moment it is placed. The
board is [`5273-steel-traps-study.png`](5273-steel-traps-study.png),
drawn by `scripts/assets/5273-steel-traps-study.mjs` from
`scripts/assets/steel-trap-vocab.mjs`. That vocabulary stacks on board
H's `steel-venom-vocab.mjs` and through it on board G's wild kit, board
F's footwork, board E's preparation kit, board C's rim rule and board
A's arrow, strike and bar line, down to `steel-study-vocab.mjs`. The doc
is the reasoning and the renderer notes.

The board takes boards A to H whole: the strike and the bar line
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
([`5273-steel-wild-study.md`](5273-steel-wild-study.md)) and the venom,
the ember and the gas
([`5273-steel-venoms-study.md`](5273-steel-venoms-study.md)). For
ground it reads the Elementalist's area and ward studies
([`5273-fire-areas-study.md`](5273-fire-areas-study.md),
[`5273-earth-wards-study.md`](5273-earth-wards-study.md)) as the house
rules for a signature on a ground effect, and imports neither kit. It
adds **one idea across all ten: the Ranger leaves something on the
ground, and it goes off later, away from the Ranger.** The standing trap
is seen only by the Ranger's own team; the spring is a message of its
own, centred on the trap, that everyone sees. Every payoff is that
spring message or a later pulse's, never the laying. What separates the
ten is the laid shape, the spring at the centre and which fields each
hit carries: `damage`, `applied`, `burned`, `knocked`, `interrupted`,
`healed`. Condition lengths, damage, heals, the count of foes and a
trap's time left are amounts and never drive a look.

The board is thirteen rows of four panels at 1.4 px/u, 1076 by 4796 px,
1756 KB: the family row, one row per skill in its beats, a row of the
floors, the two views of one spot and the stack, and the reads-apart
row with traps in a fight and the reduced-motion stills. Every row
was inspected, some only downscaled, and the reads-apart row at
1 px/u. A trap's area is 81 u, 113 px at the study's scale, so the
spring panels show its flash running past the panel's edge.

## Family language

- **The laid thing.** One small flat shape per trap, 11 to 16 u across,
  lit from the north-west with a short shadow to the south-east, as
  `docs/art/visual-style.md` asks of anything on the ground, and still:
  - the **coil**, an iron ring with eight barbs out: Barbed Trap;
  - the **pot**, clay seen from above, its lid split by an ember cross:
    Flame Trap;
  - the **bag**, a lumpy grit sack tied at the neck: Dust Trap;
  - the **board**, a plank with a three-by-three grid of short points,
    gold-rimmed for the elite: Spike Trap;
  - the **nest**, a ring of twigs round a venom-green coil: Viper's
    Nest;
  - the **wire**, two pegs and a taut steel line, a little off level so
    it is never read as a bar: Tripwire;
  - the **bomb**, a dark clay ball under a gold band, its fuse unlit:
    Smoke Trap, the elite;
  - the **noose**, a rope loop and its tail to a peg: Snare;
  - the **bodkin**, one long steel point on an iron plate: Piercing
    Trap;
  - the **well**, a ring of water and ten stones round the renderer's
    icon: Healing Spring.
- **The gather**, the cast: four bits of the trap (a barb, an ember, a
  lump of grit, a point, a venom drop, a peg, a bit of the bomb, a rope
  loop, a steel point, a stone with water) drawn in from r+14 to the
  Ranger's rim at the four diagonals over the cast's `progress`, where
  they go under the body. A trap lies at its caster's feet
  (`anchor: "caster"`), so under the Ranger.
- **The spring**, at the trap's centre, over the renderer's area flash:
  - the **snap**, the coil broken open and its barbs thrown out flat,
    7 to 17 u, with four bleeding flecks: Barbed Trap;
  - the **flare**, board H's tongue three times off the pot, 9 to 15 u
    up, and six of its embers rising to 19 u: Flame Trap;
  - the **billow**, eight grit clouds rolling out low to 0.45 of the
    area: Dust Trap;
  - the **spikes**, seven steel points thrust up 9 to 15 u round the
    elite's gold ring: Spike Trap;
  - the **lash**, three venom serpents striking out along the ground
    to 24 u: Viper's Nest;
  - the **twang**, the wire parting at its middle and each half
    whipping back to its peg: Tripwire;
  - the **smoke**, a ring of dark clouds in the renderer's blind smoke
    rolling out low to 0.5 of the area round the gold ring: Smoke Trap;
  - the **cinch**, the noose drawn tight to its peg: Snare;
  - the **bolt**, the one bodkin driven up, its tip to 16.8 u, a spark and shards to about 20 u:
    Piercing Trap;
  - the **welling**, water rising off the well's stones and a ripple
    out to the area's edge, at each scheduled pulse: Healing Spring.
- **The marks**, on each body the spring took, keyed on the hit's own
  fields, each in the colour of the renderer's cue it hands over to:
  - the **nick**, `damage`: a steel chevron on the rim facing the trap,
    pointing up out of the ground, and a spark. One whatever the count;
  - the **jaw**, `applied` crippled: two steel jaws closing on the
    body's south rim and two puffs of the crippled cue's dust
    `#c9b48a`;
  - the **bleed**, `applied` bleeding: two drops in the bleeding cue's
    red `#ff7b72` falling off the jaw;
  - the **fangs**, `applied` poison: two punctures on the south rim and
    two of board H's venom drops rising off them;
  - the **lick**, `burned`: two of board H's tongues off the south rim;
  - the **veil**, `applied` blind: a band of the blind cue's smoke
    `#14141f`, edged in its `#7d7d99`, across the head; with `applied`
    dazed, one pale star `#fff3b0` at its end;
  - the **heave**, Spike Trap's `knocked`: three points under the
    renderer's lying body;
  - the **trip**, Tripwire's `knocked`: the wire taut across the shins
    of the lying body, at the wire's own slant;
  - the **snuff**, `interrupted`: an Energy-blue spark at the near hand,
    capped in the blind smoke;
  - the **rise**, `healed`: a pale water ring at the body's feet and
    three drops up its south side.
- **Borrowed, never copied.** Board H's venom green, the ember and its
  tongue come from `steel-venom-vocab.mjs` for the two traps that carry
  the same conditions: the nest's coil and the fangs are its venom, the
  pot's cross, the flare and the lick its ember and tongue. Board H's gas
  puff is Choking Gas's and no trap reuses it; Smoke Trap's interrupt is
  the snuff, read apart from it. The gold of the two elites is board A's.
- **Timing.** The springs run 300 ms (the twang, the cinch, the bolt),
  350 ms (the spikes), 400 ms (the snap), 450 ms (the flare, the lash),
  500 ms (the billow, the smoke) and 600 ms (the welling); the marks
  400 to 600 ms. The renderer's area flash (0.4 s), its pool, edge,
  icon and pip, its condition cues, lying pose, cast glow and floats are
  under everything and never repainted.

### Beside boards A to H

Board A owns the arrow and the strike; no trap draws a shaft, a smear or
board A's strike, and the nick is a chevron out of the ground, not a
point in from the flight. Board B's pin is a steel shaft at the near
hand; the snuff sits at the same hand and is a capped blue spark. Board
E's take is the spark at the grip; the gather is at the feet, where the
trap goes. Board F and G's marks are on the band and the rim; nothing
of board I is on the Ranger once the cast is done. Board G's serpent
(Serpent's Quickness) waves along the band; Viper's Nest's serpents
strike along the ground at the trap. Board H puts a colour on the arrow
or the blow and marks the entry on the chest; board I's colours come up
from the ground, at the legs: the fangs beside board H's burst, smear
and tip, the lick beside its embers, kindle and burst ring. The
Elementalist's areas own their whole floor; a trap is one small thing at
the centre and a brief spring, and the area itself stays the renderer's.

## The ten

Each skill's row is four panels: the laying, the standing trap as the
Ranger's team sees it, the spring, and the later pulse, the end or the
other read. For Healing Spring: the laying, a pulse, a pulse that
healed, and a pulse with nobody hurt.

### Barbed Trap

A 2 s cast, one spring, area 81: piercing damage, crippled and
bleeding. The laying is the gather; the message after it has only
`skill-used` on the Ranger and no `area`, and draws nothing of ours.
Standing, for the Ranger's team only: the renderer's pool, solid edge
and owner pip, its icon moved to the east rim because an aura art owns
the centre, and the coil at the centre, still. No trigger ring. The
spring is its own message under `ranger.barbed-trap` with `area` at the
trap: the renderer's flash, the snap at the centre, and on each foe hit
the nick, the jaw and the bleed. Who stepped in is not on the message,
so every foe hit reads the same. The fourth panel is the same spring as
a foe sees it, the first it ever sees of this trap: its own side blue,
the Ranger red, the flash in foe red, the same snap and marks. The
crippled and bleeding worn afterwards are the renderer's cues.

### Flame Trap

A 2 s cast, springs at its end too, three pulses a second apart,
area 81: fire damage and burning. The pot stands. The spring carries
`area`, `damage` and `burned` per foe: the flare, and on each foe the
nick and the lick, two tongues off the legs in the burning cue's orange.
Then the trap becomes a pulse ground effect that everyone sees, and two
more messages come under the same skill id, each with `area`, a second
apart: each plays the same flare and the same marks, only on the foes
it hit. That sprung area is the renderer's plain violet area, dashed for
the foes, still, with no flames: `groundArt` reads only a `pulse` act
and `groundMotion` gives a trap skill no swirl. That stays the
renderer's. `burnSeconds` is an amount and never drawn.

### Dust Trap

A 2 s cast, 25 Energy, springs at its end too, five pulses a second
apart, area 81: blind and typeless damage. The bag stands. The spring
and each of the four later pulses is a message with `area`, `applied`
blind and `damage` per foe: the billow under the bodies, and on each
foe the nick and the veil. A foe still in the area takes the veil again
on every pulse: `applied` is the message's claim, not a new blind. A
foe that walked out wears the renderer's blind cue and gets nothing of
ours.

### Spike Trap (elite)

A 2 s cast, springs at its end too, two pulses a second apart,
area 81: piercing damage, crippled and a knockdown. The board stands,
its gold rim the elite's. The spring and the later pulse each carry
`area`, `damage`, `applied` crippled and `knocked` per foe: the spikes,
and on each foe, in the renderer's lying pose, the heave and the jaw.
On a knocked hit the heave stands in the nick's place: points up under
the body are the blow. The pose is the renderer's; the heave never lifts
or turns the body. The later pulse comes a second on, while a foe the
spring knocked down is still down (`KNOCKDOWN_SECONDS` 2,
`types.ts:1661`), and a body already down cannot be knocked down
(`canBeKnockedDown`, `effects.ts:1187`). So that foe's pulse hit has no
`knocked`: the nick and the jaw only. The pulse heaves only a foe it
newly knocks down, such as one that walked in after the spring.

### Viper's Nest (Beast Mastery)

A 2 s cast, one spring, area 81: piercing damage and poison. The nest
stands, a venom coil in a ring of twigs. The spring carries `area`,
`damage` and `applied` poison per foe: the lash, three venom serpents
striking out along the ground, and on each foe the nick and the fangs.
It must read apart from board H's three poisons, which are on arrows and
blows and mark the entry on the chest: the fangs come up at the legs,
from the ground. The fourth panel is the trap that never springs: at
90 s a trap that does not spring at its end just leaves the list, as it
does when its owner leaves the match or the 32 cap drops it. The nest's
aftermath fades, for the Ranger's team only; it claims no spring.

### Tripwire

A 2 s cast, one spring, area 81: piercing damage, and a knockdown only
on a foe already crippled (`if target-has-status crippled`). The wire
stands. On foes that were not crippled the spring carries `area` and
`damage` only: the twang and the nick. On a foe already crippled its hit
also has `knocked`, and it gets the trip, the wire across the shins of
its lying body, standing in the nick's place. The trip is drawn only where `knocked` says so, never
guessed from the foe's crippled cue. Under a Barbed Trap laid first on
the same spot, both spring on one tick in id order, the Barbed message
cripples and the Tripwire message trips, each its own message.

### Smoke Trap (elite)

A 2 s cast, one spring, area 109, the widest of the ten: blind and
dazed, no damage. The bomb stands. The spring carries `area` and
`applied` blind and dazed per foe: the smoke, low under the bodies, and
on each foe the veil with its pale dazed star. No nick: no damage, no
float. Applying Dazed interrupts only a spell the foe is casting
(`interruptIfCastingSpell`, `effects.ts:1352-1362`), so a foe casting a
spell also has `interrupted` on its hit, and it gets the snuff at the
near hand. A foe casting a signet or an attack skill, or casting nothing,
gets nothing more. The snuff is blue and smoke, never board B's steel
pin, never board H's grey-green puff.

### Snare

A 1.5 s cast, 5 Energy, one spring, area 81: crippled only. The noose
stands. The spring carries `area` and `applied` crippled per foe and
nothing else, yet each is a hit (a status alone makes one): the cinch,
and on each foe the jaw. No nick, no float. The fourth panel is the
laying cut short: a landed attack interrupts a trap's cast unless
Trapper's Focus is worn. That is the cast's `stopped` beat, the
renderer's: the gather draws nothing, and with no trap there is no
standing look.

### Piercing Trap

A 2 s cast, one spring, area 81: piercing damage, and a second piercing
blow on a foe wearing Cracked Armor. The bodkin stands. The spring
carries `area` and `damage` per foe: the bolt and the nick. Piercing
Trap is the plain one and reads apart by its bodkin and its bolt, not by
a mark. A foe wearing Cracked Armor takes two `damage` events in the one
message, a hit with `damage` 2: the board draws one nick for it all, and
the second float is the renderer's.

### Healing Spring

A trap by type only: its act is a `pulse` on allies and the Ranger,
five pulses 2 s apart from the moment it is placed, area 40: a heal. No
foe springs it, and there is no standing trap: the area goes into every
snapshot, so everyone sees it, foes too. The laying is the gather, four
stones with water. Each pulse plays on its schedule, from the frame's
`pulses`: the welling, water rising off the stones and a ripple out to
the edge. The renderer keeps the icon at the centre for a pulse art, so
the well is a ring of stones at r 15 round it. A pulse that healed is
its own message with `area` and `healed` per ally: the renderer flashes
the area, and each ally healed, the Ranger among them, gets the rise.
An ally at full health gets no heal event and no rise. A pulse with
nobody hurt sends no message: the welling plays on its schedule and
nothing rises. It reads apart from a Monk's heal by where the heal comes
from, water up from the ground, never light from above; and from a trap
going off because it wells, and nothing snaps, flares or strikes.

## Reads apart

- **The ten laid things.** At 1 px/u: a ring with barbs, a disc with a
  cross, a lumpy sack, a gold-rimmed square, a twig ring with a green
  coil, a line between two pegs, a dark ball with a gold band, a rope
  loop with a tail, one point standing, a ring of stones. Each its own
  silhouette before its colour.
- **The cripples.** Barbed Trap, Spike Trap, Snare and Tripwire's trip.
  Barbed's jaw comes with the bleed, Spike's with the heave on a lying
  body, Snare's alone and with no nick, and Tripwire's trip has no jaw
  at all: it knocks a foe that was crippled, it does not cripple.
- **The two blinds.** Dust Trap and Smoke Trap both put the veil on.
  Dust's comes with the nick and the billow, again on every pulse;
  Smoke's with the dazed star and no nick, once, in the widest smoke.
- **The fires and poisons beside board H.** Flame Trap's lick stands off
  the legs; Incendiary Arrows' embers rise from the chest, Kindle's
  tongue and Ignite's ring sit at the entry. Viper's Nest's fangs come
  up at the legs; Poison Arrow's burst, Apply Poison's smear and Poison
  Tip Signet's tip sit at the entry. Same colours, the cue's hand-over;
  apart by place and shape, and by the spring at the trap.
- **The two knockdowns.** Spike Trap's heave, points under the body, on
  every foe it hits; Tripwire's trip, a wire across the shins, only on
  the crippled. Both on the renderer's lying pose.
- **Smoke Trap's interrupt.** The snuff, a capped blue spark at the near
  hand, against board B's pin (a steel shaft with a spark) and board H's
  gas (a grey-green puff with neither).
- **What a foe sees against what the team sees.** Before the spring, a
  foe sees nothing, a watcher nothing, the Ranger's team the renderer's
  ground and the laid thing. At the spring, everyone sees the same snap
  or flare and the same marks; only the renderer's flash and team rings
  change colour with the viewer.
- **Healing Spring among the heals.** Water from the ground, a ring of
  stones; never a Monk's light, never a trap's strike.

## The stack

Traps are laid three deep on one spot. Barbed, Flame and Spike Trap
springing on one tick are three messages at one centre, in id order,
with conditions from each on the same foes. The board's stack panel
shows it: the snap on the ground, the flare and the spikes standing
over it, and on each foe one jaw, the bleed, the lick and the heave on
the lying body. Marks of the same kind coincide at the same place: no
smear, no doubling into a bigger mark. Beside it, a sprung Flame Trap's
pulse plays its flare again in the renderer's plain area next to a fresh
Barbed spring, and a standing nest lies under an ally and a foe
fighting, still and flat, the bodies on top of it. Nothing reaches r+8
over a body or above the bar line: the flare's tongues reach 15 u above
the trap and its embers fade by 19 u, the spikes 15 u, the bolt's tip 16.8 u and its spark and shards about 20 u,
all under r+8 (22 u) for a body standing on the trap; the clouds stay on
the ground; every mark is inside the body's own r+8.

## Floors

- **Heavenly ground `#e8dfc8`**, the risk for the grit and the rope,
  both pale browns. Each laid thing keeps its dark outline and its
  south-east shadow, so it sits on the stone; the steel reads on its
  iron edge; the venom, the embers and the smoke are the strong things
  here.
- **Wet sand `#878472`**, the risk for the bag and the twigs: grit and
  wood on grey-brown. The dark under-lumps, the shadow and the lit
  north-west face hold the shape; the coil's steel and the wire's pale
  line read first; the water ring is pale on its deep ring.
- **Training Ground grass `#353926`**, the risk for the nest: a venom
  coil in twigs on green. The coil is the bubble green, yellower than
  any grass and edged dark, and the twigs carry a lit stroke.
- **The hall `#3a3834`**, the risk for the bomb: dark clay on dark
  stone. Its lit cap and gold band hold it, as the blind cue's pale edge
  holds the smoke spring. Flame and steel glow on every floor.

## Reduced motion

Each spring is one frame held halfway: the snap at 12 u, the flare at
its full 15 u, the billow and the smoke at half reach, the spikes and
the bolt standing, the cinch at r 4, the twang mid-whip; the welling
one frame with its ripple at half reach. The marks hold their mid
frame. The laid things never move anyway, so the standing look is the
same with or without motion: nothing loops on a standing trap. Nothing
shakes.

## For the renderer

Checked against `origin/main` afe64e84f1 on 2026-12-20:
`packages/game-core/src/skills/catalog/ranger.ts`, `statuses/ranger.ts`,
`statuses/common.ts`, `effects.ts`, `match/simulation.ts`,
`packages/game-session/src/wire.ts`, `match-host.ts`,
`packages/game-protocol/src/p2p.ts`, `apps/web/src/match-view.ts`, and
`apps/web/src/render/combat-feedback.ts`, `skill-signatures.ts`,
`arena-scene.ts`, `arena-snapshot.ts`, `ground-effect-look.ts`,
`body-conditions.ts`, `cast-beats.ts`, `attack-clock.ts`,
`steel-arrows.ts`, `signatures/ranger.ts`.

- **The ten are signed nowhere yet.** None is in
  `signatures/ranger.ts`; Trapper's Focus (`:128`) and Trapper's Speed
  (`:140`) are, and change nothing a trap sends: Focus is
  `notEasilyInterrupted` and +3 Wilderness Survival
  (`statuses/ranger.ts:646-650`), Speed a 0.75 activation and 25%
  faster recharge (`:653-659`). The higher rank is an amount; the faster
  cast is the cast bar's own.
- **The standing trap is hidden information.** The host sends a team its
  own traps alone (`trapsOf`, `match-host.ts:929-934`; `WireTraps`,
  `p2p.ts:1172-1178`), and the snapshot leaves every trap out
  (`match-host.ts:1658-1663`). A watcher gets none
  (`match-view.ts:307-308`); a player's client merges its team's into
  the ground effects (`match-view.ts:637-640`). So the standing look is
  a `groundAura` art (`skill-signatures.ts:93`, `:635`) drawn from
  `WireGroundEffect` (`p2p.ts:807`: `id`, `skillId`, `team`, `x`, `y`,
  `layer`, `radius`, `endsAt`, `durationSeconds`) and nothing else. Its
  `radius` is the spring's area (`wire.ts:235-236`), not the 40 trigger
  radius, which is not on the wire: no trigger ring. The laid thing is
  small at the centre; `poolShare` keeps most of the renderer's pool.
  Declaring an aura art moves the renderer's icon to the east rim
  (`groundIconAt`, `ground-effect-look.ts:315-320`, called at
  `arena-scene.ts:6994-6999`), which is what lets the laid thing own the
  centre.
- **Sprung against standing: the `armed` flag is the developer's card.**
  A trap with more than one pulse leaves a pulse ground effect under the
  same skill id that everyone sees (`simulation.ts:3200-3222`).
  `signatureFrameOf` takes `groundPulse ?? groundAura` by skill id
  (`arena-scene.ts:7074`), and `RenderableGroundEffect`
  (`arena-snapshot.ts:623`) does not say which list it came from. So a
  `groundAura` declared for Flame, Dust or Spike Trap would also draw
  the laid pot, bag or board on the sprung area, for foes too, and claim
  a trap still waiting. The fix is a client-only `armed` flag, true for
  an effect that came from `match.traps` and false for one from
  `match.groundEffects`, set in `toArenaSnapshot` where the two lists
  are merged; the aura art draws only when it is set. No wire field. The
  six single-spring traps never leave a sprung area, so their standing
  look needs no flag.
- **How the standing look ends.** The trap leaves the list when it
  springs, when its owner leaves the match (`simulation.ts:3180-3184`)
  or when the 32 cap ends the oldest (`MAX_GROUND_EFFECTS`,
  `simulation.ts:876`, `:3080`). Each is the same to the client: the
  effect id is gone and `drawSignatureAftermaths`
  (`arena-scene.ts:7101-7124`) plays the art's `paintAftermath`. That
  aftermath is the laid thing fading as it lay, 300 ms, never a spring:
  the spring is a message's, and a trap that left without one claims
  nothing.
- **The laying message draws nothing.** The cast ends in a message with
  `skill-used` on the Ranger and no `area` (`simulation.ts:6503-6517`;
  the primary of a self skill is its caster, `:6158`; `area` is
  undefined with no `skill.area`, `:6315-6321`; the
  `create-ground-effect` itself makes no event, `effects.ts:3235-3237`),
  sent to every player (`match-host.ts:1834-1837`). Its strike is
  `onCaster` (`combat-feedback.ts:498`), so an `impact` art plays it at
  the Ranger (`playsAtCaster`, `combat-feedback.ts:214`;
  `arena-scene.ts:5201`). The art tells the two apart by `hits`: empty
  is the laying, and draws nothing; the spring never goes on the wire
  empty (`wire.ts:496`). The cast hook is the take: the gather at
  `CastFrame.feet` (`skill-signatures.ts:115`) with `progress` from the
  `casting` beat (`attack-clock.ts:68-74`), nothing for `stopped`, a
  0.15 s fade for `released`. The cast is public anyway (its bar and
  glow are the renderer's), and nothing of it outlasts the release, so
  nothing marks the spot for a foe.
- **Every spring and pulse is an `impact` keyed on its hits.** Each
  carries `area` with the trap's centre and the spring's radius
  (`simulation.ts:3498`, on the wire `p2p.ts:1052`), so `ImpactFrame.at`
  is the trap and `radius` the spring's (`arena-scene.ts:5202-5205`).
  Every hit lies inside the area, so `bounds(x, y, radius)` covers them:
  no `hitBounds`. The marks key on `StrikeHit` fields
  (`combat-feedback.ts:116-158`; `ImpactHit`, `skill-signatures.ts:290`):
  `damage > 0` for the nick (`:297`), `applied` for the jaw, bleed,
  fangs, veil and star (`:322`, filled at `combat-feedback.ts:359`),
  `burned` for the lick (`:299`, `combat-feedback.ts:394`), `knocked`
  for the heave and the trip (`:336`, `combat-feedback.ts:403`),
  `interrupted` for the snuff (`:343`, `combat-feedback.ts:405`),
  `healed > 0` for the rise (`:304`). A foe with only a status applied
  is still a hit (`combat-feedback.ts:400`). Which knockdown it is comes
  from the skill id. `healedFor` and `burnSeconds` are never read.
- **The later pulses: replayed per message, the schedule cut.**
  `pulseTimes` reads only a `pulse` act (`skill-signatures.ts:691-699`),
  so a sprung trap's pulse area gets no schedule. Each later pulse of
  Flame, Dust and Spike Trap is its own message with `area`
  (`simulation.ts:3254`), and the impact plays on each: the same strike
  every time. A schedule for sprung traps (`pulseTimes` reading
  `act.trap.spring` for an effect not `armed`) would be the developer's
  card and is not needed. The sprung area's plain look
  (`groundArt`, `ground-effect-look.ts:42-57`; `groundMotion`, `:182-190`)
  stays the renderer's.
- **A trap that springs at its end.** Flame, Dust and Spike Trap at 90 s
  spring with nobody in reach: the first pulse's message has no events
  and never goes on the wire (`wire.ts:496`), so nothing of ours plays.
  But the pulse effect is still made (`simulation.ts:3200-3202`), so the
  renderer's plain area appears, for everyone, for the pulses' length,
  and a foe who walks in during it is hit by a later pulse, which plays
  like any other. With a foe in reach the end is a spring like any
  other. Whether a step or the clock sprang it is not on the frame and
  is never drawn.
- **Who stepped on it** is not on the message. The spring is centred on
  the trap and every foe in the area is a hit; no look singles one out.
- **The area flash stays.** `combat-feedback.ts:825-836` flashes every
  message's area in the caster's side's colour as the viewer reads it,
  for 0.4 s (`AREA_FLASH_SECONDS`, `arena-snapshot.ts:482`; drawn at
  `arena-scene.ts:2759-2765`). The spring sits inside it and never draws
  a ring of its own at the area's edge. Healing Spring's heal messages
  carry `area` too, so a pulse that healed also flashes; the welling
  sits inside that flash.
- **No `casterBounds`.** A trap springs anywhere, often screens from the
  Ranger, and from a dead owner (`simulation.ts:3161-3168`). Every beat
  after the cast plays at the trap and on the bodies hit; nothing is
  drawn at the Ranger, so nothing needs `casterBounds`
  (`skill-signatures.ts:438`).
- **The cues, pose and glow are the renderer's.** Crippled, bleeding,
  poison, burning, blind, dazed and cracked armor are its cues
  (`body-conditions.ts:25-59`, colours `:291-303`), the knockdown its
  lying pose (`arena-scene.ts:4092-4096`), the cast its glow
  (`cast-beats.ts:60`). The marks share the cues' colours so the
  hand-over reads as one thing, and none lasts as long as the status. A
  reapply on a foe already crippled still sends `status-applied`
  (`effects.ts:1653-1654`), so `applied` is the message's claim, not a
  new condition.
- **Smoke Trap's interrupt.** Applying Dazed interrupts a spell being
  cast (`effects.ts:1664-1666`; `interruptsSpells`,
  `statuses/common.ts:34`; `interruptIfCastingSpell`,
  `effects.ts:1352-1362`), which sends `interrupted`. It cuts only
  spells: a foe casting a signet or an attack skill, or nothing, gets no
  `interrupted` and no snuff.
- **Piercing Trap's second blow** is a second `damage` event in the same
  message (`catalog/ranger.ts:6345`), so the hit's `damage` is 2
  (`combat-feedback.ts:118-119`). One nick for any count.
- **Healing Spring is a `groundPulse` plus an `impact`.** Its area is in
  every snapshot (`match-host.ts:1658-1663`), so the `groundPulse` art
  (`skill-signatures.ts:68`, `:633`) gets its schedule from
  `pulseTimes` (`arena-scene.ts:7079-7087`): five pulses, 2 s apart,
  from `startedAt`. The welling is `paintBurst` on each. The rise is an
  `impact` keyed on `healed`. A pulse that heals nobody sends no heal
  event (`effects.ts:700-702`), so no message. A pulse art keeps the icon
  at the centre (`groundIconAt`), so the well rings it.
- **Floors.** A trap lies on its layer (`WireGroundEffect.layer`) and
  springs only for foes sharing that floor (`simulation.ts:3193`). The
  aura and the aftermath draw on its deck as the generic ground does
  (`arena-scene.ts:6978-6984`, `:7121-7122`); the spring's `at` is lifted
  the same way (`arena-scene.ts:5205`).
- **The bar line.** Nothing reaches r+8 over a body nor above the health
  bar (`OVER_HEAD` 6 u over `tall`, `steel-arrows.ts:80`, `:315`). The
  tallest things are the bolt (its tip at 16.8 u, its spark and shards to about 20 u), the flare's tongues (15 u) and its
  embers (fading by 19 u) and the spikes (15 u), all at the trap's centre
  and under r+8 (22 u) even for a body standing on it. The clouds stay on
  the ground, under the bodies; every mark is inside the body's r+8.
- **No amount, no heuristic, no wire field.** No look reads a condition
  length, the damage, the heal, the count of foes or a trap's time left.
  No client timer decides a payoff: every mark is one message's hit, and
  Healing Spring's welling is the frame's own `pulses`. The two gaps are
  named: the `armed` flag (the developer's card, slice I2) and a sprung
  trap's pulse schedule (cut).

### Slice cut

- **I1, the single springs:** Barbed Trap, Viper's Nest, Tripwire,
  Snare, Piercing Trap. Five `cast` hooks (the gather), five
  `groundAura` laid things with their aftermath, five `impact` springs
  with their marks keyed on `damage`, `applied` and `knocked`. No gap:
  a single spring never leaves a sprung area, so no `armed` flag.
- **I2, the multi-pulse and odd ones:** Flame Trap, Dust Trap, Spike
  Trap, Smoke Trap, Healing Spring. The same three hooks for the four
  traps, with the later pulses replaying the impact per message; Smoke
  Trap's snuff on `interrupted`; Healing Spring's `groundPulse` welling
  and `impact` rise. The one developer-card gap belongs here: the
  client-only `armed` flag, without which Flame, Dust and Spike Trap
  ship with no standing look (the impact alone is still honest).

## Out of scope

Boards A to H and their slices (issues 5464, 5472, 5474, 5488, 5491,
5499, 5500, 5506, 5508, 5516, 5517, 5519, 5532, 5533, 5542, 5557, 5558,
5560, 5567 and 5568), Trapper's Focus and Trapper's Speed included. The
rituals and Infuriating Heat (boards J, K and L); the rest of Beast
Mastery and pets (boards M to P); the renderer's generic ground pool,
edge, icon, pip and area flash, its condition cues, lying pose, cast
glow, guard beats and floats; sound; mechanics; game code.

## Open points for the architect

- **A standing-trap look for the Ranger's team:** yes, as recommended:
  small and still, a `groundAura` art with the laid thing at the centre
  and no trigger ring. The `armed` flag is the developer's card on I2,
  as recommended; the code confirms it is needed only for Flame, Dust
  and Spike Trap, so I1 ships its five standing looks without it.
- **The laying message:** the impact draws nothing on it (empty `hits`),
  as recommended. The cast hook's gather is the take.
- **The later pulses:** each replays the spring strike per message, as
  recommended. No pulse schedule for sprung traps.
- **Piercing Trap's second blow:** one nick for all, as recommended. The
  cracked armor is the renderer's cue and the second float is its own;
  an event count reads as an amount.
- **Smoke Trap's `interrupted`:** a small mark of its own, the snuff, as
  recommended, read apart from board B's pin and board H's gas.
- **Healing Spring on this board, drawn as a pulse area:** confirmed. It
  is the tenth `type: "trap"`, but its look is the well and the welling
  on its schedule, never a spring.
- **The slice cut:** I1 the single springs, I2 the multi-pulse and odd
  ones with the `armed` flag, as above.
- **One correction to the issue:** a Flame, Dust or Spike Trap that
  springs at its end with nobody in reach is not simply gone. Its first
  message is dropped, but its pulse area still appears for everyone
  (`simulation.ts:3200-3202`), the renderer's plain area, and its later
  pulses hit anyone who walks in. Nothing of ours plays until one does.
