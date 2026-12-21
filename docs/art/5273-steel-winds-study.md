# The winds and the body rituals: signature study (Ranger slice, board K)

Part of #5273. Board K of the Ranger's line: the seven nature rituals
that turn the air round a spirit or act on a body's adrenaline, Energy
or corpse. Winnowing, Quickening Zephyr, Roaring Winds, Favorable
Winds, Infuriating Heat, Famine and Pestilence. The board is
[`5273-steel-winds-study.png`](5273-steel-winds-study.png), drawn by
`scripts/assets/5273-steel-winds-study.mjs` from
`scripts/assets/steel-wind-vocab.mjs`. That vocabulary stacks on board
J's `steel-ritual-vocab.mjs` and through it on boards A to I, down to
`steel-study-vocab.mjs`. Board L stacks on this one. The doc is the
reasoning and the renderer notes.

The board takes **board J's spirit and ritual kit whole**, as
[`5273-steel-rituals-study.md`](5273-steel-rituals-study.md) specifies
it: the renderer's stag untouched, one small flat lit still land patch
at its feet, the 7 u token on the halo's ink disc keyed on
`creatureSkillId`, the planting, the arrival on first sight, the two
ends (plain and cracked), gold as the stag's and the elite rim's alone,
nothing filling the 1190 reach, and J's renderer notes. It borrows
board H's condition marks for the reads apart
([`5273-steel-venoms-study.md`](5273-steel-venoms-study.md)), board I's
bleed ([`5273-steel-traps-study.md`](5273-steel-traps-study.md)), board
A's strike and bar-line rule
([`5273-steel-arrows-study.md`](5273-steel-arrows-study.md)) and the
binding ghost from the Ritualist's study
([`5273-spirit-bindings-study.md`](5273-spirit-bindings-study.md)). It
adds **one idea across all seven: the Ranger plants a stag, and the air
round it turns.** The same stag, planting, token and ends as board J;
a board K patch is what the wind or the blight leaves on the ground, so
it reads in J's grammar and apart from J's ten. It is neutral, as J's:
both sides wear it and see the same. The standing stag is the look; a
payoff exists only for the two whose rule sends a message, Famine and
Pestilence.

Numbers are rank 12 in `packages/game-core/src/skills/catalog/ranger.ts`
(`:1215`, `:3255`, `:3780`, `:4050`, `:1653`, `:3883`, `:3623`, in the
table's order) and `statuses/ranger.ts` (`:205`, `:361`, `:417`,
`:474`, `:291`, `:439`; Pestilence has no status). Every one is a 2 s
cast on self, one summon of `kind: "spirit"`, `look: "nature-spirit"`,
idle, `onDeath: "vanish"`, no `deathBurst`, level 8 and 164 Health
(`spiritBody`, `shared.ts:311`). Six carry an aura on everyone in
`RANGE_NATURE_RITUAL` (1190 units, `distances.ts:53`); Pestilence has
`aura: undefined` and `onDeathInRange: { kind: "spread-conditions",
radius: AREA_IN_THE_AREA }` (109, `distances.ts:22`; `catalog :3663`,
`:3670`):

| Skill                    | Cost, recharge | Life  | The rule                                                       |
| ------------------------ | -------------- | ----- | -------------------------------------------------------------- |
| Winnowing                | 5, 60 s        | 198 s | physical damage taken +4                                       |
| Quickening Zephyr        | 25, 60 s       | 75 s  | skills recharge twice as fast, cost 1.3 of base                |
| Roaring Winds            | 10, 60 s       | 150 s | chants and shouts cost 4.2 more                                |
| Favorable Winds          | 5, 60 s        | 198 s | a bow's arrows fly twice as fast, +6 damage (Marksmanship)     |
| Infuriating Heat (elite) | 5, 30 s        | 102 s | adrenaline gained 0.594 faster (Expertise)                     |
| Famine (elite)           | 10, 15 s       | 150 s | a bearer's Energy drops to 0: 60 typeless, from the stag       |
| Pestilence               | 5, 60 s        | 150 s | no aura; a death in reach: the corpse's conditions to the sick |

## Family language

- **The stag, the planting, the arrival, the ends, the token place.**
  Board J's, unchanged. The kit draws them through J's functions; the
  only things board K adds are the seven patches, the seven tokens and
  the two payoffs. J's `arrival`, `ending` and `patch` draw a board K
  patch with no copy, because `steel-wind-vocab.mjs` adds the seven to
  J's `PATCH` and `PATCH_R` tables of its own instance; `token`,
  `plantingHand` and `cracked` wrap J's and fall through to J's for
  J's ten.
- **The land patch.** One small flat shape per ritual at the stag's
  feet, 14 to 18 u across (footprint radii 7.6 to 8.5 u), lit from the
  north-west with a south-east shadow cast in the patch's own shape, as
  `docs/art/visual-style.md` asks of anything on the ground, and still.
  The epic has learnt that per-skill detail 2 to 3 px across does not
  read in game, so **each patch is one bold silhouette** at 1 px/u, and
  its inner marks are only a second read:
  - the **chaff**, a straw swath combed straight, a rounded bar 17 by
    6 u with two husk grooves along it: Winnowing;
  - the **curl**, one leaf-green comma, fat at its outer end and
    narrowing as it curls in one and a quarter turns: Quickening
    Zephyr;
  - the **fan**, grass laid flat in a wedge from a point on the west,
    opening east through 100 degrees, its far edge five tufts:
    Roaring Winds;
  - the **chevron**, dust driven into one broad ">" pointing east:
    Favorable Winds;
  - the **baked clay**, a jagged seven-sided terracotta tile split by a
    broad dark Y with red heat in its seams, gold-rimmed: Infuriating
    Heat, the elite;
  - the **bitten earth**, a grey disc of bare earth with one round
    mouthful taken out of its east side, the bite's edge tooth-marked,
    one withered stalk lying across it, gold-rimmed: Famine, the elite;
  - the **blight**, a lobed mustard blot, five round lobes, three dark
    violet blotches sunk in it: Pestilence.
- **The token in the halo.** The seven in small, 7 u, on J's ink disc
  inside the halo the renderer draws behind the stag's head, under its
  bar: a bar, a curl, a wedge, a chevron, a clay disc with a red Y in
  gold, a bitten grey disc in gold, a lobed blot with violet. Keyed on
  `creatureSkillId`, never `name`. All seventeen nature rituals of
  boards J and K are the same gold animal; the token is the word at
  range, the patch the word up close.
- **The two payoffs**, at the hit only. _Famine's bite_, 400 ms, on the
  hit with `damage` under `ranger.famine`: two grey jaws of bare earth
  close on the bearer's lower rim from west and east, three teeth each
  pointing in, snap shut on the rim at 0.6 and fade. Ground part, drawn
  under the body, inside r+8. _Pestilence's catch_, 500 ms, on each hit
  with `applied` under `ranger.pestilence`: a mustard ring closes from
  r+5 to the catcher's rim carrying two violet blotches at fixed
  angles (south-east, south-west), and fades on landing. Air part,
  inside r+8 and under the bar. Both on friend and foe alike.
- **Gold stays the stag's.** `#ffd96b`, the renderer's stag colour,
  in J's planting and arrival rings; the elite rim `#d4a72c` on the
  baked clay and the bitten earth and nowhere else of board K. Each
  patch has its own: chaff `#d6c79e` with husk `#6b5232`, leaf
  `#86cf9c` with dark `#2c6146`, grass `#9aa64c` with dark `#465020`,
  dust `#bdb2a0` with dark `#5e5649`, clay `#b5603a` with heat
  `#ff4a2a`, bare `#8b8780` with dark `#36332e`, blight `#8f8a34` with
  sick `#5a2f56`. Violet is board K's alone and Pestilence's alone.
- **Nothing fills the reach.** As J: the renderer's ring is the only
  mark of the 1190 edge; the patch stays at the stag's feet; bodies in
  reach wear no mark.

### Beside boards A to J

Board A owns the arrow and the strike: under Winnowing or Favorable
Winds an archer's shot is board A's, unchanged. Board H's venom, ember
and gas ride an arrow or mark a body; board K's heat lies in clay under
a stag and its blight on the ground, and the catch is a ring, not a
drop or a puff. Board I's bleed is two drops under the jaw; the catch
sits on the rim, clear of the top and bottom. Board J's ten are earth:
soil, mud, sand, thorns, fire, frost, still water, growth, balance.
Board K's seven are what moving air or blight leaves: a combed swath,
a curl, laid grass, driven dust, baked clay, bitten earth, a sick
blot. Nothing of J's ten is straight, hooked, wedged or pointed, and
nothing of K's is round and plain. The Elementalist's air is a bolt
or a gust in the air and its wards own their floor; the Monk's wards
are rings. The Necromancer's Epidemic spreads conditions from a cast
on a target and is that skill's own art; the Mesmer's Mind Wrack fires
on the same `bearer-energy-drops-empty` trigger
(`statuses/mesmer.ts:998`) under its own skill id, so its art and
Famine's bite never meet.

## The seven

Each skill's row is four panels: the planting, the arrival, the
standing stag with its patch (or, for Famine and Pestilence, the
payoff), and the end or the other read.

### Winnowing

The chaff. The +4 is folded into each hit's `amount` under the
attacker's own message (`damage.ts:424`): an amount, never drawn. The
fourth panel is a physical hit in reach: board A's strike, stuck shaft
and float, unchanged. A mark on a physical hit because its body wears
`winnowing` would join a worn status, a step behind, to a hit; cut, as
J cut Conflagration's.

### Quickening Zephyr

The curl. Faster recharge and dearer casts are amounts on the skill
bar. Its fourth panel is the replaced end: a second Zephyr by the same
team in reach ends the first as an expiry, nothing sent; the old curl
closes while the new one arrives, and the two are not paired.

### Roaring Winds

The fan. The surcharge is an amount on the bar; a shout in reach plays
its own art and nothing of ours. Its fourth panel is J's killed end:
`death` in the killer's message, the fan cracked along three seams and
six tufts of grass thrown flat to r+8.

### Favorable Winds

The chevron, pointing east always: no frame field gives the wind a
heading, and the stag's facing is the renderer's pose, not the wind's,
so the decal never turns. A bow shot leaves at its archer's speed
(`#release`, `simulation.ts:9986-9990`), so the arrow already flies
faster on the wire (`WireProjectile.flightSeconds`, `p2p.ts:800`) and
the renderer's flight shows it. The +6 is in the hit's `amount`. The
fourth panel is board A's arrow, unchanged. A streak or recolour on an
archer's arrow because the archer wears `favorable-winds` is cut and
named as a gap only (see the renderer notes).

### Infuriating Heat (elite)

The baked clay. Faster adrenaline is an amount on the bar: no glow and
no heat shimmer on a body. Its fourth panel is the foe's view: the
renderer rims the stag red, and the patch, token and ring are the same.

### Famine (elite)

The bitten earth. The payoff is the bite, on the message under
`ranger.famine` whose source is the stag, with `damage` on the bearer,
and `death` if it kills; the death pose is the renderer's. Once per
drop: a body staying at 0 or walking in at 0 takes nothing
(`nature-rituals-4.test.ts:193`, `:210`), so nothing plays. The drain
that emptied the bar is its own message and never joined. No thread
from the stag.

### Pestilence

The blight, and **no ring**. The payoff is the catch on each catcher,
on the message under `ranger.pestilence` whose source is the stag:
hits with `applied`, never on the corpse. The panel shows a corpse, a
foe and an ally near it with a condition (the renderer's drop cue), each
caught, and a well foe nearby who bore no condition and catches
nothing. Its fourth panel is two Pestilence stags of one team standing
together, no ring on either, and nobody sick near a death: nothing.

## Decisions on the open points

- **The seven and the board L line:** confirmed as the issue has them.
  Board K is the four winds (Winnowing, Quickening Zephyr, Roaring
  Winds, Favorable Winds) and the three on the body (Infuriating Heat,
  Famine, Pestilence). Board L takes the eight Beast Mastery rituals:
  Fertile Season (`catalog :3204`), Predatory Season (`:3460`), Edge of
  Extinction (`:3563`), Energizing Wind (`:3676`), Primal Echoes
  (`:3728`), Lacerate (elite, `:3935`), Symbiosis (`:3998`) and
  Toxicity (`:4206`).
- **Wind patches still**, as J's: recommended and taken. A slow loop
  would cost a frame per stag per draw, put movement on the ground
  that no frame field drives, and need its own reduced-motion still;
  the shapes already say "wind" (the curl curls, the fan is laid, the
  chevron points), and J's rule keeps many stags free.
- **Favorable Winds:** any arrow streak or recolour is cut, named as a
  gap only. The faster flight is the renderer's already. Board A's
  arrow stays unchanged.
- **Pestilence: no ring**, and that is fine. The patch and token name
  it; a ring keyed on a client constant (109 or 1190) would be a look
  not from a frame field. **No corpse-to-catcher line**: cut by the
  rules, the corpse is not in the message and finding it is a timing
  join.
- **The impact on the cast message:** draws nothing, as J's. The
  planting is the `cast` hook's.
- **The slice cut:** K1 the four winds, K2 the body rituals, both
  waiting on J1's developer card (#5607's spirit-body hook and the
  nature-spirit arrival and end). Board K adds no card of its own.

## Reads apart

- **The four winds against each other.** At 1 px/u, by silhouette
  before colour: a straight band (chaff), a comma (curl), a wedge
  (fan), a point (chevron). Four values too: pale straw, mid green,
  olive, warm grey.
- **Infuriating Heat against Conflagration's embers and board H's
  ember.** The baked clay is light clay with dark seams and red heat,
  jagged; J's embers are bright dots on dark ash, round, and Greater
  Conflagration's nine round five white-hot under gold; board H's ember
  is a flame on a standing body and never on the ground. Both gold
  elites differ in value: light tile against dark disc.
- **Famine against Muddy Terrain's mud and Quicksand's sand.** The
  bitten earth is grey, gold-rimmed and bitten; the mud dark, printed
  and plain-edged; the sand pale, spiralled and round under gold. The
  bite (grey jaws on the rim) against J's sink (a sand whorl with a
  blue mote at the feet): no mote, no whorl.
- **Pestilence against board H's gas and Tranquility's still water.**
  The blight is a lobed mustard blot with violet in it; the still water
  a dark oval with one ring; H's gas a grey-green puff in the air at a
  caster's hand. The catch is a mustard ring on the rim with violet
  blotches on its lower diagonals, clear of the top (the renderer's
  flames), the upper flanks (its bubbles), the sides (the figure cues)
  and the bottom (its drops, board I's bleed); board H's burst is green drops thrown
  back along a flight. One catch per hit, never one per condition and
  never coloured by which, so it never reads as a condition cue.
- **The four winds against board L's Energizing Wind.** Energizing
  Wind (`catalog/ranger.ts:3676`) is board L's, a Beast Mastery ritual
  named for wind but acting on Energy, so it must not borrow K's air
  grammar: no band, comma, wedge or point. Board L draws its patch from
  its own Energy and beast reads, and K's four keep the wind shapes to
  themselves. Its token likewise stays off K's four silhouettes.
- **The stag against the binding ghost.** As J: a gold animal on a patch
  of changed ground against a green-grey human on stakes; both rings
  the renderer's green, except Pestilence's, which has none.
- **Board K against board J.** Row 0's third panel puts a Conflagration
  stag and an Infuriating Heat stag side by side: one stag, one ring,
  one token place; only the patch and token differ.

## What both sides see

The same. The ritual is neutral and nothing in it is hidden: the patch,
token, planting, arrival, ends, bite and catch are drawn alike for a
Ranger's ritual and a foe's, on a friend and on a foe. The renderer's
team rim on the stag is the only side read, and it is the renderer's.
The Infuriating Heat row's fourth panel is the foe's view.

## The stack

A body may wear several ritual statuses from several stags (different
ids); one status from two stags of the same skill is worn once, named
for the first (`#projectAuras`, `simulation.ts:3590-3612`). Pestilence
adds nothing worn. Nothing on the body says which, and nothing of ours
reads it. A board J and a board K stag side by side each keep their own
patch and token; overlapping patches sit by feet y, as the stags do.

The stack panel puts a Ranger's Famine beside a foe's Quicksand and a
foe caster at 1 Energy shooting: Quicksand's drain is one message (the
sink, the -1), and the drop to 0 fires Famine's next (the bite, the
-60), `nature-rituals-4.test.ts:222`. Two messages, two arts at the same
feet, never joined: the bite does not wait for the sink, and neither
reads the Energy bar.

Several Pestilence stags of one skill answer a death once
(`#diedInRange`, one per skill, `simulation.ts:10903-10911`), so one
catch per catcher per death. And **a second Pestilence by the same team
does not end the first**: `#summon` only ends an older same-skill
spirit in reach when the template has an aura radius
(`simulation.ts:2731-2743`), and Pestilence's is `undefined`. Two
Pestilence stags of one team can stand together, as the row's fourth
panel draws; each simply expires or is killed.

## Floors

- **The Training Ground**, the darkest floor: the blight is the darkest
  board K patch and keeps a lit north-west edge, as
  `dark-decals-on-dark-floors` asks; the baked clay's heat and the
  curl's green are the loud ones.
- **The Isle's wet sand `#c7b48c`** and **the Hall `#9a9fa3`**: the
  chaff and the chevron are the pale patches, and their dark husk and
  dust outlines and their cast shadows carry them on pale sand. The
  bitten earth's grey is a value off the Hall and lives on its bite,
  its gold rim and its dark stalk.
- **The Heavenly marble `#e8dfc8`** and **the Frozen snow `#dfe9f1`**:
  every board K patch is darker than both and reads on its outline
  first. The stag is gold on cream and is the renderer's concern
  (#4428), not this board's.

Every patch keeps its outline, lit edge and cast shadow on any floor,
the token's ink disc holds it in the halo, and the bite and the catch
are the only things that leave the stag, both at a body.

## Reduced motion

J's stills for the planting (the cast's middle), the arrival (the patch
full, the ring at its middle width, the motes at mid climb) and the
ends (the patch at half; a killed end's bits at their far spots). The
patches never animate, the winds included, and the stag's bob is
already 0 (#4428). Famine's bite is one held frame, the jaws shut on
the rim; Pestilence's catch one held frame, the ring at r+2. Nothing
shakes, nothing loops.

## For the renderer

Checked against `origin/main` c1c3e3474e on 2026-12-21:
`packages/game-core/src/skills/catalog/ranger.ts`, `statuses/ranger.ts`,
`triggers.ts`, `effects.ts`, `damage.ts`, `match/simulation.ts`,
`packages/game-session/src/wire.ts`, `packages/game-protocol/src/p2p.ts`,
`apps/web/src/match-view.ts`, and `apps/web/src/render/combat-feedback.ts`,
`skill-signatures.ts`, `arena-scene.ts`, `arena-snapshot.ts`,
`spirit-bindings.ts`, `body-conditions.ts`, `steel-arrows.ts`,
`signatures/ranger.ts`.

- **The seven are signed nowhere yet.** None is in
  `signatures/ranger.ts`, nor in the open Ranger slices.
- **Board J's developer card comes first.** The standing look has no
  hook on main: standing spirit art is drawn only for
  `creatureLook === BINDING_LOOK` (`arena-scene.ts:4504-4525`), and
  `groundAura` is read only for a ground effect (`signatureFrameOf`,
  `arena-scene.ts:7067`). The nature-spirit arrival and end are not
  drawn: `spiritChanges` reads only `BINDING_LOOK`
  (`spirit-bindings.ts:394-402`), as do `observeSpirits`
  (`arena-scene.ts:4425-4445`) and `spiritDeathsOf`
  (`combat-feedback.ts:302-307`). Board J put that client card on J1
  (#5607's spirit-body hook keyed on `creatureSkillId`, and the
  nature-spirit arrival and end). Board K adds no card of its own: its
  patches and tokens draw through J1's hook, its arrival and ends
  through J1's widened reads. Until it ships, K is the planting and the
  two payoffs.
- **Which ritual is which.** All seven bodies share
  `look: "nature-spirit"` and J's stag. The skill id is on the wire
  creature (`skillId`, `wire.ts:765`), renamed `creatureSkillId` by the
  client (`match-view.ts:747`, `arena-snapshot.ts:154`): the one key
  for the patch and the token. Never the body's `name`.
- **The cast message** is `skill-used` on the Ranger and nothing else
  (`onCaster`, `combat-feedback.ts:498-500`), so an `impact` art plays
  at the Ranger (`playsAtCaster`, `combat-feedback.ts:214-221`). For
  Famine and Pestilence the same art also plays on every payoff
  message; tell them apart by `onCaster` with no hits (the cast)
  against hits with no `skill-used` (a trigger or death-in-range
  message, whose source is the spirit). The impact draws nothing on
  the cast.
- **The spawn spot.** As J: `#spiritSpawn` (`simulation.ts:2788`, chosen
  at `:6389`) walks the stag 24 u beside the Ranger. No card.
- **Winnowing, Quickening Zephyr, Roaring Winds, Infuriating Heat:**
  nothing on any message; their look is the standing only. Winnowing's
  +4 is inside the attacker's `amount` (`damage.ts:424`); a mark on a
  physical hit under Winnowing would join the worn status (projected
  by `#projectAuras`, `simulation.ts:3523`, after the step's hits) to
  a hit: cut. The surcharge, recharge, cost and adrenaline rate are
  amounts.
- **Favorable Winds.** The faster arrow is the renderer's flight
  already (`#release`, `simulation.ts:9986-9990`; `flightSeconds`,
  `p2p.ts:800`). Reading `flightSeconds` for a streak is an amount, and
  a streak or recolour because the archer wears `favorable-winds` is a
  state read joined to a lagging aura: **cut, named as a gap only**, as
  J's Conflagration. Board A's arrow (`steel-arrows.ts`) stays
  unchanged.
- **Famine.** One message per drop to 0 (`#fireEnergyEmpty`,
  `simulation.ts:3413-3428`, each step at `:5043`): `hadEnergy` at least
  1, now below 1. Both teams. The source is **the spirit**: a trigger
  is credited to whoever applied the status (`FiredTrigger`,
  `triggers.ts:31-36`), and the projected status names the spirit
  (`simulation.ts:3612`); logged by `#logFired`
  (`simulation.ts:7212-7225`). `ImpactFrame.at` is the bearer's feet
  (`skill-signatures.ts:367`). Key on the hit with `damage`
  (`ImpactHit.damage`, `skill-signatures.ts:302`) under
  `ranger.famine`, never the amount, never the Energy bar. A kill
  carries `death`; the pose is the renderer's. With Quicksand in reach
  the drain and the bite are two messages, two arts, unjoined
  (`nature-rituals-4.test.ts:222`).
- **Pestilence.** No worn status and **no ring**: `creatureAuraRadius`
  is `null` with no aura (`simulation.ts:653-655`, sent at
  `wire.ts:764`), the client maps it to `undefined`
  (`match-view.ts:746`), and `spiritRingAlpha` draws none
  (`arena-snapshot.ts:1092-1101`). That is fine: the patch and the
  token name it. The payoff: when a non-spirit body dies within 1190 of
  a living Pestilence on its floor (`#diedInRange`,
  `simulation.ts:10887-10921`), each condition the corpse bore lands
  on every living non-spirit within 109 of the corpse that already
  bears a condition, both teams (`#pestilence`,
  `simulation.ts:10973-10999`; `landCaughtCondition`,
  `effects.ts:1514`, which logs `status-applied`;
  `nature-rituals-3.test.ts:250`). One message under
  `ranger.pestilence`, source the spirit, no `area`
  (`simulation.ts:10913-10920`), hits with `applied` on each catcher,
  never on the corpse, so `at` is the first catcher's feet. Key on hits
  with `applied` (`ImpactHit.applied`, `skill-signatures.ts:327`),
  never on which conditions, never on how many. No condition on the
  corpse, or nobody sick near it: no events, no message. The death is
  the killer's message: never joined. **A line or drift from the corpse
  to the catcher is cut**: the corpse is not in the message, and
  finding it is a timing join.
- **No thread from the stag to the hit** on Famine or Pestilence. It
  would need `casterBounds` (#5403, `skill-signatures.ts:443`), and the
  message's caster is the spirit, up to 1190 u from the hit. The payoff
  plays at the hit only.
- **The departure.** As J's: expiry sends nothing; `death` in the
  killer's message; a new ritual of the same skill by the same team
  ends the old one in reach as an expiry, nothing sent, even past
  spirit range (`#summon`, `simulation.ts:2731-2743`;
  `spirits.test.ts:244`, `:255`, both Winnowing). **Except
  Pestilence**: that replacement runs only for a template with an aura
  radius, so a second Pestilence lives beside the first. Two ends, J's
  plain and cracked. Never the remaining time.
- **The stack.** One status from two stags is worn once, named for the
  first (`simulation.ts:3590-3612`); Pestilence adds nothing worn.
- **Floors.** The auras and Pestilence's answer reach only their own
  floor (`sharesFloor`, `simulation.ts:3598`, `:10899`, `:10986`); the
  patch lies on the stag's layer, on its deck as the ring is
  (`drawSpiritRings`, `arena-scene.ts:7131-7146`).
- **How the art sits on the renderer's.** The patch is ground art under
  the stag by feet y, never over it; the token sits on J's ink disc
  inside the halo and under the stag's bar; the stag figure, its bob,
  wisp, halo, bar and ring are not repainted. The status icons in the
  effects monitor are untouched. The arrow flight is board A's and the
  renderer's. The catch keeps off the condition cues' places
  (`body-conditions.ts`: flames on the top edge, drops off the bottom,
  bubbles on the upper flanks, at most two per body): its ring closes
  to the rim and its two blotches sit on the lower diagonals, south-east
  and south-west (0.25π and 0.75π), clear of the bubbles (-π/2 ± 1), the
  drops (π/2) and the figure cues at the torso's sides (0 and π). The bite
  is drawn under the body, so the death pose and the floats stay on
  top.
- **Reduced motion.** J's stills; the patches never animate; the bite
  and the catch one held frame each.
- **Amounts never drive a look.** No spirit lifetime or remaining time,
  no damage or adrenaline amount, no Energy level, no `flightSeconds`,
  no count of bodies in reach, no count of conditions caught. Nothing
  on this board reads one.
- **Nothing reaches r+8 over a body, nor above the bar line**
  (`OVER_HEAD`, `steel-arrows.ts:80`, `:315`): the token under the
  stag's own bar; the bite's jaws at most r+7.8 on the lower rim; the
  catch from r+5 inward, its blotches inside r+8, below the catcher's bar.

### Gaps, named

- **Favorable Winds' faster arrow:** no streak, no recolour. Cut; named
  only, as J's Conflagration.
- **Winnowing's +4 on a hit:** inside the amount; no mark. Cut.
- **Pestilence's reach:** no ring on main, and none asked for. Not a
  gap: the patch and token name it.
- **Pestilence's corpse:** not in the message; no line, no mark at it.
  Cut.
- **The standing look, the arrival and the ends:** J1's developer card,
  not this board's.

### Slice cut

- **K1, the four winds:** Winnowing, Quickening Zephyr, Roaring Winds,
  Favorable Winds. Four `cast` hooks (J's planting with the K token),
  four standing patches with their halo tokens keyed on
  `creatureSkillId`; no payoff, nothing on any hit. **Waits on J1's
  developer card** (#5607's spirit-body hook, the nature-spirit
  arrival and end): the patches, tokens, arrival and ends draw through
  it. Only the planting ships without it.
- **K2, the body rituals:** Infuriating Heat, Famine, Pestilence. Three
  `cast` hooks, three standing patches with their tokens, and two
  `impact` payoffs: Famine's bite keyed on `damage` under
  `ranger.famine`, Pestilence's catch keyed on `applied` under
  `ranger.pestilence`, each telling the cast message apart by
  `onCaster` with no hits. **Waits on J1's developer card** for the
  patches, tokens, arrival and ends; the planting and the two payoffs
  ship without it.

## Out of scope

Boards A to J and their slices (issues 5464, 5472, 5474, 5488, 5491,
5499, 5500, 5506, 5508, 5516, 5517, 5519, 5532, 5533, 5542, 5557, 5558,
5560, 5567, 5568, 5576, 5582, 5583, 5584, and J's slices once filed).
Board J's developer card (spirit-body hook, nature-spirit arrival and
end) is J1's, not this board's. Board L, the eight Beast Mastery
rituals (Fertile Season, Predatory Season, Edge of Extinction,
Energizing Wind, Primal Echoes, Lacerate, Symbiosis, Toxicity); the
rest of Beast Mastery and pets (boards M to P); the renderer's stag,
its bob, wisp, health bar and range ring, the arrow flight, the status
icons, the condition cues, the death pose, the cast glow and the
floats; a ring for Pestilence; the aura walk (J declined it); sound;
mechanics; game code.
