# The seasons and the predators: signature study (Ranger slice, board L)

Part of #5273. Board L of the Ranger's line: the eight Beast Mastery
nature rituals, four that change what a body has or pays and four that
hunt the hurt, the bleeding and the sick. Fertile Season, Symbiosis,
Energizing Wind, Primal Echoes, Toxicity, Predatory Season, Edge of
Extinction and Lacerate. The board is
[`5273-steel-seasons-study.png`](5273-steel-seasons-study.png), drawn
by `scripts/assets/5273-steel-seasons-study.mjs` from
`scripts/assets/steel-season-vocab.mjs`. That vocabulary stacks on
board K's `steel-wind-vocab.mjs`, through it on board J's
`steel-ritual-vocab.mjs`, and on boards A to I, down to
`steel-study-vocab.mjs`. It closes the Ranger's nature rituals: boards
J, K and L are all twenty-five. The doc is the reasoning and the
renderer notes.

The board takes **board J's spirit and ritual kit whole, through board
K's**, as [`5273-steel-rituals-study.md`](5273-steel-rituals-study.md)
and [`5273-steel-winds-study.md`](5273-steel-winds-study.md) specify
it: the renderer's stag untouched, one small flat lit still land patch
at its feet, the 7 u token on the halo's ink disc keyed on
`creatureSkillId`, the planting, the arrival on first sight, the two
ends (plain and cracked), gold as the stag's and the elite rim's alone,
nothing filling the 1190 reach, and J's renderer notes. It borrows
board H's gas for the reads apart
([`5273-steel-venoms-study.md`](5273-steel-venoms-study.md)), board I's
bleed ([`5273-steel-traps-study.md`](5273-steel-traps-study.md)), board
G's Archer's Signet seal
([`5273-steel-wild-study.md`](5273-steel-wild-study.md)), board A's
strike and bar-line rule
([`5273-steel-arrows-study.md`](5273-steel-arrows-study.md)), K's bite
and catch, and the binding ghost from the Ritualist's study
([`5273-spirit-bindings-study.md`](5273-spirit-bindings-study.md)). It
adds **one idea across all eight: the Ranger plants a stag, and a beast
has been here.** The same stag, planting, token and ends as boards J
and K; a board L patch is a beast's sign left on the ground, one bold
silhouette each, and each of the three payoffs is a beast's mark at a
body's feet.

The eight are every skill in `catalog/ranger.ts` with
`type: "nature-ritual"` and top-level
`attributeId: "ranger.beast-mastery"`: Fertile Season (`catalog
:3204`), Predatory Season (`:3460`), Edge of Extinction (`:3563`),
Energizing Wind (`:3676`), Primal Echoes (`:3728`), Lacerate (elite,
`:3935`), Symbiosis (`:3998`) and Toxicity (`:4206`). Each is a 2 s
cast, `target: "self"`, one `summon` of `kind: "spirit"`,
`look: "nature-spirit"`, idle, `onDeath: "vanish"`,
`onePerOwner: false`, level 8 and 164 Health at rank 12 (`spiritBody`,
`shared.ts:311`), except Energizing Wind, level 5 and 100. Six carry
`aura: { statusId, affects: "all", radius: RANGE_NATURE_RITUAL }`
(1190, `distances.ts:53`). **Two are odd ones.** Edge of Extinction
has no aura and an `onDeathInRange` of `damage-same-type` below 90%
(`catalog :3611`), so, as K's Pestilence, it has no worn status and no
ring. Lacerate is the only Ranger ritual with a `deathBurst`: Bleeding
21 s on everyone in reach below 90%, at its every end (`:3982`).

| Skill              | Cost, recharge, life |                                          What a body in reach has | The payoff message                                                                         |
| ------------------ | -------------------: | ----------------------------------------------------------------: | ------------------------------------------------------------------------------------------ |
| Fertile Season     |      15e, 60 s, 75 s |              +130 max Health, +8 armor (`statuses :354`); amounts | none                                                                                       |
| Symbiosis          |      5e, 60 s, 198 s |               +125 max Health per enchantment (`:469`); an amount | none                                                                                       |
| Energizing Wind    |      15e, 60 s, 48 s | skills cost 15 less (floor 10), recharge 25% slower (`:405`); bar | none                                                                                       |
| Primal Echoes      |      5e, 60 s, 198 s |                          signets cost 10 Energy (`:412`); the bar | none                                                                                       |
| Toxicity           |     15e, 60 s, 150 s |  Poisoned or Diseased: 2 more pips (`:513`); `healthPips`, amount | none (degeneration is never a message under the skill)                                     |
| Predatory Season   |      5e, 60 s, 198 s |      healing 0.8; a landed blow heals the attacker 5 (`:386-397`) | one per landed blow by a hurt bearer: source the attacker, one hit on itself with `healed` |
| Edge of Extinction |      5e, 60 s, 198 s |                                     nothing worn; no ring on main | one per death answered: source the stag, hits with `damage` on each of the kind below 90%  |
| Lacerate (elite)   |     10e, 15 s, 198 s |                            Bleeding: 2 more pips (`:452`); amount | one per end of the stag: source the Ranger, hits with `applied` bleeding on each below 90% |

## Family language

- **The stag, the planting, the arrival, the ends, the token place.**
  Board J's, unchanged, through board K's kit. The only things board L
  adds are the eight patches, the eight tokens and the three marks. J's
  `arrival`, `ending` and `patch` draw a board L patch with no copy,
  because `steel-season-vocab.mjs` adds the eight to J's `PATCH`,
  `PATCH_R`, `TOKEN` and `BITS` tables of its own instance, as K added
  its seven; the patch grammar helpers (`at`, `blot`, `castShadow`,
  `goldRim`, `litEdge`, `SQ`) are K's, exported for L.
- **The land patch.** One small flat shape per ritual at the stag's
  feet, 14 to 18 u across (footprint radii 7.7 to 8.7 u), lit from the
  north-west with a south-east shadow cast in the patch's own shape, as
  `docs/art/visual-style.md` asks of anything on the ground, and still.
  The epic has learnt that per-skill detail 2 to 3 px across does not
  read in game, so **each patch is one bold silhouette** at 1 px/u, a
  beast's sign, and its inner marks are only a second read:
  - the **fertile turf**, a broad bright leaf 17 by 11 u pointed at
    both ends, lying north-east, a dark midrib, and a cloven hoofprint
    pressed in its middle: Fertile Season;
  - the **knot**, two runners, one green and one tan, each bent into a
    loop and linked through the other, 17 u across: Symbiosis;
  - the **horseshoe**, seven pale blue stones set in a U of radius 6 u
    open to the east, each a small lit plate: Energizing Wind;
  - the **seal-stone**, a squared slate 13 u a side, turned a little,
    chamfered, pressed with one ring: Primal Echoes;
  - the **toadstools**, three flat teal caps, 9, 8 and 7 u across, in
    a trefoil, cream spots on each: Toxicity;
  - the **paw**, a round patch of tawny earth 16 u across with one big
    print pressed into it, a broad pad and four toes: Predatory
    Season;
  - the **long bone**, one bleached bone 17 u long lying north-east to
    south-west, a narrow shaft with two knobbed ends: Edge of
    Extinction;
  - the **claw rakes**, three gashes torn through turf from the
    north-west to the south-east, 15 u long, red in the furrow, a lit
    green lip of torn turf, gold-rimmed: Lacerate, the elite.
- **The token in the halo.** The eight in small, 7 u, on J's ink disc
  inside the halo the renderer draws behind the stag's head, under its
  bar: a leaf with two dark dots, two linked loops, five stones in a U,
  a square with a ring, three teal dots with cream centres, a pad and
  four toes on tawny, a pale dumbbell, three red strokes in a gold
  ring. Keyed on `creatureSkillId`, never `name`. All twenty-five
  nature rituals of boards J, K and L are the same gold animal; the
  token is the word at range, the patch the word up close.
- **What the board promises at game zoom.** At range (the token at 7 u,
  the patch at 14 to 18 u under a 44 u stag) the eight say one thing,
  **a Beast Mastery stag**, as J's ten say a ground stag and K's seven
  a wind stag; the halo token tells a watcher which, if they look. Up
  close the silhouette names the one: a leaf, two loops, a U, a square,
  three caps, one print, a bone, three gashes. Row 10 of the board
  shows the eight at 1 px/u.
- **The three marks**, at the hit only, one family: **a beast's mark at
  a body's feet**, a ground part drawn under the body and inside r+8,
  so the death pose and the floats stay on top, told apart by one bold
  thing each. _Predatory Season's feed_, 300 ms, on the hit with
  `healed` under `ranger.predatory-season`: one small paw print presses
  in at the attacker's lower rim, the pad at r+1.5 to r+5.3, four toes
  to r+7.6, pointing away from the body; tawny with a dark rim, so it
  holds on a dark floor. _Edge of Extinction's cull_, 400 ms, on each
  hit with `damage` under `ranger.edge-of-extinction`: two pale bones
  cross under the body on its diagonals, their knobbed ends sliding in
  from r+8 to r+5.6; only the four ends show past the rim, an X of bone
  at the feet. _Lacerate's rake_, 400 ms, on each hit with `applied`
  bleeding under `ranger.lacerate`: three red gashes tear across the
  ground under the body from the north-west to the south-east, their
  ends out past the rim on both sides. All three on friend and foe
  alike, pets included.
- **Gold stays the stag's.** `#ffd96b`, the renderer's stag colour, in
  J's planting and arrival rings; the elite rim `#d4a72c` on the claw
  rakes and nowhere else of board L. Each patch has its own: turf
  `#5c9b3d` with hoof `#2b1d10`, vine `#6f9f3a` with runner `#c0a060`,
  stone `#7f9bbd`, slate `#6c6774` with press `#16141a`, cap `#2e8a76`
  with spot `#efe6c8`, tawny `#c08a4a` with pad `#3a2310`, bone
  `#e3d9bd` with dark `#6a6150`, gash `#7c1b17` with lit `#d8382e`.
  Teal is board L's alone and Toxicity's alone; violet stays K's
  Pestilence's.
- **Nothing fills the reach.** As J: the renderer's ring is the only
  mark of the 1190 edge; the patch stays at the stag's feet; bodies in
  reach wear no mark.

### Beside boards A to K

Board A owns the arrow and the strike: under Fertile Season or
Predatory Season an archer's shot is board A's, unchanged, and
Predatory Season's feed is the attacker's own second message, not the
blow's. Board H's venom, ember and gas ride an arrow or mark a body;
board L's toadstools lie on the ground under a stag, and the rake is a
gash in the ground, not a drop or a puff. Board I's bleed is two drops
under the jaw, in the air; the rake is three gashes on the ground.
Board J's ten are earth: soil, mud, sand, thorns, fire, frost, still
water, growth, balance. Board K's seven are what moving air or blight
leaves. Board L's eight are a beast's sign: a hoofprint in a leaf,
linked runners, stones set in a U, a pressed seal, toadstools, a paw,
a bone, claw rakes. Nothing of J's ten or K's seven is a leaf, a loop,
a U, a square, three caps, a print, a dumbbell or three gashes. The
Monk's heals are hands and light on the healed body and the
Ritualist's are a spectral hand or an urn; the feed is a print on the
ground at the attacker's feet and plays only under
`ranger.predatory-season`. The Necromancer's Vampiric line draws from a
foe; the feed draws from nobody, the heal is the Ranger's own. Boards
M to P, the pets, are the pet's own figure, its attacks and its
shouts; nothing on board L reads a body as a pet.

## The eight

Each skill's row is four panels: the planting, the arrival, the
standing stag with its patch (or, for the three predators, the payoff),
and the end or the other read.

### Fertile Season

The fertile turf. The +130 is in each body's `maxHealth` and the +8
armor nowhere on the wire: amounts, never drawn. The standing panel
has a pet in reach wearing it as any body; the client knows a pet only
by `creatureLook` and `ownerId`, and nothing here needs more. The
fourth panel is a foe's arrow on an ally in reach: board A's strike,
unchanged; the longer bar is the renderer's own bar. A glow on a
bearer for its bigger Health is a state read J's rule forbids.

### Symbiosis

The knot. The bonus is in `maxHealth`, rising and falling with each
enchantment (`nature-rituals-2.test.ts:203`): an amount and a count,
never drawn; an enchantment's own art is its own. Its fourth panel is
the replaced end: a second Symbiosis by the same team in reach ends
the first as an expiry, nothing sent; the old knot closes while the
new one arrives, and the two are not paired.

### Energizing Wind

The horseshoe. Cheaper casts and slower recharge are amounts on the
skill bar. Its level 5 and 100 Health are the renderer's bar. Its
fourth panel is J's killed end: `death` in the killer's message, the
horseshoe cracked along three seams and six pale stones thrown flat to
r+8. The stones are a U, never K's band, comma, wedge or point, and
never Quicksand's blue mote.

### Primal Echoes

The seal-stone. The signet cost is an amount on the bar; a signet used
in reach plays its own art (board G's Archer's Signet seal in the
fourth panel) and nothing of ours. The fourth panel is also the foe's
view: the renderer rims the stag red, and the patch, token and ring are
the same.

### Toxicity

The toadstools. The extra degeneration is in a bearer's `healthPips`
(`wire.ts:840`, `match-view.ts:759`), only while it is Poisoned or
Diseased (`nature-rituals-2.test.ts:277`): an amount, and degeneration
is never a message under the skill (`cause: "degeneration"`,
`skillId: undefined`, `simulation.ts:4601`). The fourth panel is a
Poisoned foe in reach: the renderer's bubbles and arrows, nothing of
ours. A mark on a body because it wears `toxicity` and is Poisoned
joins two state reads to no event: cut, named as a gap only.

### Predatory Season

The paw. The payoff is the feed, on the message under
`ranger.predatory-season` whose source is **the attacker, not the
spirit** (`applyRiders`, `weapon-attack.ts:1003-1050`), with one `heal`
on the attacker itself (`nature-rituals.test.ts:362`): the attacker is
both the message's caster and its one hit, and `ImpactFrame.at` is the
attacker's feet. Each physical blow a bearer lands, swing, arrow or
attack skill, not a wand's or staff's (`weapon-attack.ts:1025`). At
full Health the heal does nothing and sends no event (`applyHeal`,
`effects.ts:701-703`), so nothing plays. The blow is the attacker's own
message, board A's or the weapon's, never joined. The 20% cut on
healing is an amount; a Monk's heal in reach plays its own art,
smaller, and nothing of ours. The fourth panel is the scrum: four
bearers trading blows, four prints, each under its own body, 300 ms,
gone before that body's next swing.

### Edge of Extinction

The long bone, and **no ring**. The payoff is the cull, on the message
under `ranger.edge-of-extinction` whose source is the stag, no `area`
(`#logFired`, `simulation.ts:7212-7225`): hits with `damage` on every
living non-spirit of the dead one's kind within 1190 of the stag and
below 90% Health, both teams, `death` on any it kills, never on the
corpse. The panel shows a human corpse, a hurt foe and a hurt ally each
culled with the renderer's float, and a well foe who takes nothing.
Nothing at the corpse, no line from it or from the stag: neither is in
the hit. Its fourth panel is two Edge stags of one team standing
together, no ring on either, and a death with nobody of its kind hurt
in reach: nothing. The kind is the sim's (`speciesOf`,
`simulation.ts:12860-12882`); the client never reads a species.

### Lacerate (elite)

The claw rakes. The payoff is the rake, on the message under
`ranger.lacerate` whose source is **the Ranger who planted it, not the
spirit** (`#burstLeaving`, `simulation.ts:3634-3705`, `sourceId:
owner.id` at `:3703`), no `area`: hits with `applied` bleeding on each
living non-spirit within 1190 of the stag and below 90%, at its every
end, expiry, kill or replacement alike. The panel shows the stag's
plain end at the stag, two bled bodies raked where they stand with the
renderer's drops, a well foe untouched and the Ranger, the message's
source, with nothing at it. The two sit together without being joined:
the burst plays at each bled body only, J's end plays at the stag,
nothing travels between them. The fourth panel is the replaced end:
the old stag goes through `#leaving` and then `#burstLeaving`, so it
bursts too while the new one arrives. The Ranger's own Bleeding, if it
stands hurt in reach, is `casterApplied`, never a hit: nothing plays
there. The extra pips on a Bleeding bearer are an amount; a mark for
wearing `lacerate` while Bleeding is cut, as Toxicity's.

## Decisions on the open points

- **The eight, the rule and the boards M to P line:** confirmed as the
  issue has them. Every `nature-ritual` with top-level
  `attributeId: "ranger.beast-mastery"`, exactly eight, is board L;
  Viper's Nest is board I's trap; the 31 other Beast Mastery skills are
  boards M to P, M pounces 7, N strikes 7, O shouts and stances 10, P
  skills 7.
- **Predatory Season:** a quiet ground mark, **kept**. The feed is
  300 ms, under the body, inside r+8, one print per body at a time
  (a body's next blow is at least 1.33 s away at the fastest swing),
  and the scrum panel stays readable with four at once. If the
  developer's build shows it busier than the panel, the fallback is
  to cut it and name it, not to shrink it: a smaller print stops
  reading before it stops showing.
- **Edge of Extinction: no ring**, and that is fine. The patch and the
  token name it; a ring keyed on a client constant (1190) would be a
  look not from a frame field. **No line from the corpse or the stag**:
  cut by the rules; the corpse is not in the message, the stag is the
  caster up to 1190 u away, and finding either is a timing join or
  `casterBounds`.
- **Lacerate:** the burst plays at each bled body only, never from the
  stag's spot and never joined to its end, which is J's at the stag.
  **The Ranger-only bleed stays unplayed and named**, not a developer
  card: when the Ranger is the only one bled, the message has no hits
  and `playsAtCaster` is false, so nothing plays; a `casterApplied`
  case would be the developer's, like board E's `casterLost`, and no
  slice asks for it.
- **Toxicity and Lacerate on a bearer that is also Poisoned, Diseased
  or Bleeding:** no mark, J's rule. Bodies in reach wear no mark and
  the condition cue is the renderer's.
- **The impact on the cast message:** draws nothing, as J's and K's.
  The planting is the `cast` hook's.
- **No caster-drawn art on any of the three.** On Edge of Extinction
  the message's caster is the spirit, up to 1190 u from a hit; on
  Lacerate it is the Ranger, who may stand anywhere; on Predatory
  Season it is the attacker, who is also the hit, and the mark is at
  the hit already. `casterBounds` (#5403) is not asked for.
- **The slice cut:** L1 the seasons and the costs, L2 the predators,
  both waiting on J1's developer card (#5607's spirit-body hook and
  the nature-spirit arrival and end). Board L adds no card of its own.

## Reads apart

Row 10 of the board, at 1 px/u.

- **The eight against each other**, by silhouette before colour: a
  leaf, two loops, a U, a square, three caps, one print, a bone, three
  gashes. None of J's ten nor K's seven takes any of them.
- **Fertile Season and Symbiosis against Nature's Renewal and each
  other.** J's Nature's Renewal is a dark round turf with bright
  sprouts standing up; the fertile turf a bright pointed leaf with a
  dark hoofprint; the knot two linked loops, one of them tan.
- **Lacerate against Brambles and board I's bleed.** J's brambles are
  canes with thorns; the claw rakes three straight gashes under gold;
  I's bleed two drops in the air under the jaw. The rake is on the
  ground; the drops, the renderer's and I's, are in the air.
- **Toxicity against K's blight and board H's venom and gas.** K's
  blight is one lobed mustard blot with violet in it; the toadstools
  three teal caps with cream spots; H's gas a grey-green puff in the
  air at a hand, H's venom a yellow-green drop on an arrow.
- **Edge of Extinction against K's bitten earth and Frozen Soil.** The
  long bone is a pale dumbbell lying north-east; K's bitten earth a
  grey disc with a bite out of it; J's rime a pale crust with cracks.
  The chaff of K's Winnowing is a plain bar, twice as wide, near
  east-west.
- **Energizing Wind against K's four winds and Quicksand.** Stones in
  a U against a band, a comma, a wedge and a point; J's sand is a pale
  whorl and its sink carries the one blue mote, which the stones never
  do.
- **Primal Echoes against Archer's Signet and Equinox.** The seal-stone
  is a square of slate pressed with one ring on the ground; G's
  Archer's Signet is a seal worn on a body's rim; J's Equinox a split
  disc, half day, half night.
- **The three marks against the kit's other marks.** The feed is one
  tawny print on the lower rim where K's bite is two grey jaws; the
  cull is pale bones out past the rim on the diagonals where K's catch
  is a mustard ring closing on the rim; the rake is red gashes on the
  ground where I's bleed is drops under the jaw and the renderer's
  bleeding cue is drops off the bottom.
- **The stag against the binding ghost.** A gold animal on a beast's
  sign, against a green-grey human on stakes; both rings are the
  renderer's green.

## What both sides see

The same thing. The ritual is neutral and nothing in it is hidden: the
auras touch all, the cull and the rake land on both teams, the feed
heals whoever landed the blow. The renderer rims the stag in the team
colour as the viewer reads it; the patch, token and ring are the same
for both. Row 4's fourth panel is Primal Echoes as the foe sees it.

## The stack

Row 9's fourth panel: a J stag (Brambles), a K stag (Winnowing) and an
L stag (Lacerate, ending) side by side, each with its own patch and
token. A knocked body Brambles already bled (J's thorns on its far rim,
I's two drops) is raked by the Lacerate ending beside it: three arts
from three messages on one body, the rake under it and inside r+8, the
thorns on its far rim, the drops in the air. Nothing joined, nothing
repainted. A body may wear several ritual statuses (different ids); one
status from two stags is worn once, named for the first
(`simulation.ts:3590-3612`). Edge of Extinction adds nothing worn, and
two Edge stags of one team stand together (row 7).

## Floors

Row 9: the study floor and the Training Ground; the Isle's wet sand
and the Hall; the Heavenly's marble and the Frozen's snow. Every patch
keeps its lit north-west edge, its dark outline and its south-east
shadow, and the token's ink disc holds it in the halo on any floor.
The long bone and the horseshoe are the pale ones and read on pale
floors by their dark outlines and shadows; the bone on snow is its
rim and its shadow. The three marks are light on a dark floor (the
feed's tawny print, the cull's bone) or outlined in their own bright
colour (the rake's red), the lesson of #5273's dark decals. The stag is
gold on cream and is the renderer's concern (#4428), not this board's.

## Reduced motion

J's stills: the arrival (the patch full, the ring at its middle width)
and the end (the patch at half). The patches never animate, and the
stag's bob is already 0 (#4428). The feed is one held frame, the print
pressed; the cull one held frame, the bones settled at r+5.6; the rake
one held frame, the three gashes torn their full length.

## For the renderer

Checked against `origin/main` 125f8d2baf on 2026-12-21:
`packages/game-core/src/skills/catalog/ranger.ts`, `statuses/ranger.ts`,
`weapon-attack.ts`, `effects.ts`, `triggers.ts`,
`match/simulation.ts`, `packages/game-session/src/wire.ts`,
`apps/web/src/match-view.ts`, and `apps/web/src/render/combat-feedback.ts`,
`skill-signatures.ts`, `arena-scene.ts`, `arena-snapshot.ts`,
`spirit-bindings.ts`, `body-conditions.ts`, `steel-arrows.ts`,
`signatures/ranger.ts`.

- **The eight are signed nowhere yet.** None is in
  `signatures/ranger.ts`, nor in the open Ranger slices (#5583, J1
  #5607, J2 #5609, and K's once filed).
- **Board J's developer card comes first.** The standing look has no
  hook on main: standing spirit art is drawn only for
  `creatureLook === BINDING_LOOK` (`arena-scene.ts:4538-4541`), and
  `groundAura` is read only for a ground effect (`:7122`). The
  nature-spirit arrival and end are not drawn: `spiritChanges` reads
  only `BINDING_LOOK` (`spirit-bindings.ts:394-402`), as do
  `observeSpirits` (`arena-scene.ts:4459-4480`) and `spiritDeathsOf`
  (`combat-feedback.ts:305-311`). Board J put that client card on J1
  (#5607's spirit-body hook keyed on `creatureSkillId`, and the
  nature-spirit arrival and end). Board K added none, and **board L
  adds none either**: its patches and tokens draw through J1's hook,
  its arrival and ends through J1's widened reads. Until it ships, L
  is the planting and the three marks.
- **Which ritual is which.** All eight bodies share
  `look: "nature-spirit"` and J's stag. The skill id is on the wire
  creature (`skillId`, `wire.ts:765`), renamed `creatureSkillId` by the
  client (`match-view.ts:747`, `arena-snapshot.ts:154`): the one key
  for the patch and the token. Never the body's `name`.
- **The cast message** is `skill-used` on the Ranger and nothing else
  (`onCaster`, `combat-feedback.ts:501`), so an `impact` art plays at
  the Ranger (`playsAtCaster`, `combat-feedback.ts:217-224`). For the
  three predators the same art also plays on every payoff message;
  tell them apart by `onCaster` with no hits (the cast) against hits
  with no `skill-used` (the payoff). **Never by `casterId`**:
  Lacerate's burst has the Ranger as caster, as the cast does. The
  impact draws nothing on the cast.
- **The spawn spot.** As J: `#spiritSpawn` (`simulation.ts:2788`) walks
  the stag 24 u beside the Ranger. No card.
- **Fertile Season, Symbiosis, Energizing Wind, Primal Echoes,
  Toxicity:** nothing on any message; their look is the standing only.
  The +130 and the per-enchantment bonus are in `maxHealth`; the +8
  armor is nowhere on the wire; costs and recharge are the bar's;
  Toxicity's extra degeneration is in `healthPips` (`wire.ts:840`,
  `match-view.ts:759`), and degeneration never sends a message under
  the skill (`simulation.ts:4601`). A mark on a bearer because it
  wears `toxicity` (or `lacerate`) and is Poisoned, Diseased (or
  Bleeding) is a state read: cut, named as a gap only.
- **Predatory Season.** One message per landed physical blow by a hurt
  bearer in 1190, both teams, pets too: the `onAttackHit` rider
  (`statuses/ranger.ts:386-397`) runs in `applyRiders`
  (`weapon-attack.ts:1003-1050`, pushed at `:1048`), source **the
  attacker**, one `heal` on the attacker, `received: "gain"`. So the
  attacker is the message's caster and its one hit, `healed` 1 on it,
  and `ImpactFrame.at` is its feet (`skill-signatures.ts:367`). Key on
  that hit's `healed` under `ranger.predatory-season`, never
  `healedFor`, never the blow (its own message, never joined). At full
  Health no event, no message (`applyHeal`, `effects.ts:701-703`). The
  heal float is the renderer's. A wand's or staff's hit never fires it
  (`weapon-attack.ts:1025`).
- **Edge of Extinction.** No worn status and **no ring**:
  `creatureAuraRadius` is `null` with no aura (`simulation.ts:653-655`,
  sent at `wire.ts:764`), and `spiritRingAlpha` draws none
  (`arena-snapshot.ts:1092`). The payoff: when a non-spirit body dies
  within 1190 of a living Edge on its floor (`#diedInRange`,
  `simulation.ts:10887-10928`), every living non-spirit of the dead
  one's species within 1190 of the spirit and below 90% Health takes
  43 typeless from the spirit, both teams (`#extinction`,
  `:10930-10966`; `speciesOf`, `:12860-12882`: a player, priest, guard
  or Guild Lord is human, a minion undead, a pet or a non-rat critter
  beast). One message under `ranger.edge-of-extinction`, source the
  spirit, no `area` (`#logFired`, `simulation.ts:7212-7225`): hits with
  `damage` on each, `death` on any it kills, never on the corpse, so
  `at` is the first hit's feet, not the corpse. Key on hits with
  `damage`, never the amount, never the species (the client has none).
  A chained answer is its own message and its own art. Several Edge
  stags of one skill, of either team, answer a death once, the hardest
  (`simulation.ts:10893-10912`). Nobody of that species hurt in reach:
  no events, no message. **A line from the corpse or from the stag is
  cut.** A second Edge by the same team does not end the first:
  `#summon` replaces only a template with an aura radius
  (`simulation.ts:2731-2743`).
- **Lacerate.** One burst message per end, expiry, kill or replacement
  alike (`#burstLeaving`, `simulation.ts:3634-3705`, run at `:5052`
  before `#removeLeaving`): each living non-spirit within 1190 of the
  stag on its floor and below 90% Health begins Bleeding
  (`nature-rituals-4.test.ts:243`). Source **the Ranger who planted
  it** (`sourceId: owner.id`, `caster: owner.combatant`, `:3703`), no
  `area`: hits with `applied` bleeding on each. Key on hits whose
  `applied` includes `bleeding` under `ranger.lacerate`. The Ranger's
  own Bleeding, if it stands hurt in reach, is `casterApplied`, never
  a hit; if the Ranger is the only one bled, hits are empty,
  `playsAtCaster` is false and nothing plays: that stays so, named as
  a gap. Nobody hurt in reach: no events, and an entry with no events
  is left off the wire (`wireCombat`, `wire.ts:496`). A Ranger gone
  from the match bursts nothing (`simulation.ts:3640-3647`). The stag's
  end is J's, drawn apart; the replaced stag goes through `#leaving`
  (`:2741`) and then `#burstLeaving`, so it bursts too.
- **No thread from the stag or the Ranger to a hit** on any of the
  three. It would need `casterBounds` (#5403,
  `skill-signatures.ts:443`), and the caster is the spirit up to
  1190 u off (Edge), the Ranger anywhere (Lacerate), or the hit itself
  (Predatory Season). The payoff plays at the hit only.
- **The departure.** As J's: expiry sends nothing; `death` in the
  killer's message; a new ritual of the same skill by the same team
  ends the old one in reach as an expiry, nothing sent, even past
  spirit range (`#summon`, `simulation.ts:2731-2743`). **Except** Edge
  of Extinction, never replaced, and Lacerate, whose every end also
  sends its burst, a replacement's too. Two ends, J's plain and
  cracked. Never the remaining time.
- **The stack.** One status from two stags is worn once, named for the
  first (`simulation.ts:3590-3612`); Edge of Extinction adds nothing
  worn.
- **Floors.** The auras, Edge's answer and Lacerate's burst reach only
  their own floor (`sharesFloor`, `simulation.ts:3598`, `:10899`,
  `:3685`); the patch lies on the stag's layer, on its deck as the ring
  is (`drawSpiritRings`, `arena-scene.ts:7178-7193`).
- **Pets.** Every board L aura and payoff touches a pet as any
  non-spirit body (`affects: "all"`); Edge of Extinction groups pets
  with non-rat critters as beasts, in the sim. The client knows a pet
  only by its `creatureLook` and `ownerId` (`match-view.ts:745`,
  `:760`), with no species, and nothing on board L needs one: Edge's
  hits name the bodies. No art keys on a body being a pet. Pet art is
  boards M to P.
- **How the art sits on the renderer's.** The patch is ground art under
  the stag by feet y, never over it; the token sits on J's ink disc
  inside the halo and under the stag's bar; the stag figure, its bob,
  wisp, halo, bar and ring are not repainted. The status icons in the
  effects monitor, the degeneration arrows and the condition cues
  (`body-conditions.ts`: flames on the top edge, drops off the bottom,
  bubbles on the upper flanks) are untouched. The three marks are
  ground parts drawn under the body, so the lying pose, the cues and
  the floats stay on top, and none reaches r+8 or the bar line.
- **Reduced motion.** J's stills; the patches never animate; each mark
  one held frame.
- **Amounts never drive a look.** No spirit lifetime or remaining time,
  no damage, heal (`healedFor`) or Health amount, no `maxHealth` or
  armor, no `healthPips`, no Energy cost, no count of bodies in reach,
  no count of enchantments, no bleed duration. Nothing on this board
  reads one.
- **No client timing heuristic.** The cast is never paired with the new
  body by time; the feed is never paired with the blow that earned it;
  the cull is never paired with the death that fired it, nor drawn
  from the corpse; the rake is never paired with the stag's end, nor
  drawn from where the stag stood.
- **Nothing reaches r+8 over a body, nor above the bar line**
  (`OVER_HEAD`, `steel-arrows.ts:80`, `:315`): the token under the
  stag's own bar; the feed's toes at most r+7.6 on the lower rim; the
  cull's knobs from r+8 inward to r+5.6; the rake's far ends inside
  r+8, all under the body and below its bar.

### Gaps, named

- **Fertile Season's Health and armor, Symbiosis's bonus, Energizing
  Wind's costs, Primal Echoes' cost, Toxicity's pips:** amounts; no
  mark. Cut.
- **A mark on a bearer that is also Poisoned, Diseased (Toxicity) or
  Bleeding (Lacerate):** a state read joined to no event. Cut; named
  only.
- **Predatory Season's blow:** the attacker's own message; the feed is
  never joined to it. Not a gap.
- **Edge of Extinction's reach:** no ring on main, and none asked for.
  Not a gap: the patch and token name it.
- **Edge of Extinction's corpse:** not in the message; no line, no mark
  at it. Cut.
- **Lacerate's Ranger-only bleed:** `casterApplied`, no hits, nothing
  plays. Named only; a developer card is not asked for.
- **Lacerate's burst and the stag's end:** two arts, apart; nothing
  travels between them. Not a gap.
- **The standing look, the arrival and the ends:** J1's developer card,
  not this board's.

### Slice cut

- **L1, the seasons and the costs:** Fertile Season, Symbiosis,
  Energizing Wind, Primal Echoes. Four `cast` hooks (J's planting with
  the L token), four standing patches with their halo tokens keyed on
  `creatureSkillId`; no payoff, nothing on any hit. **Waits on J1's
  developer card** (#5607's spirit-body hook, the nature-spirit arrival
  and end): the patches, tokens, arrival and ends draw through it. Only
  the planting ships without it.
- **L2, the predators:** Predatory Season, Edge of Extinction, Lacerate,
  Toxicity. Four `cast` hooks, four standing patches with their tokens,
  and three `impact` payoffs: the feed keyed on `healed` under
  `ranger.predatory-season`, the cull keyed on `damage` under
  `ranger.edge-of-extinction`, the rake keyed on `applied` bleeding
  under `ranger.lacerate`, each telling the cast message apart by
  `onCaster` with no hits. **Waits on J1's developer card** for the
  patches, tokens, arrival and ends; the planting and the three
  payoffs ship without it.

## Out of scope

Boards A to K and their slices (issues 5464, 5472, 5474, 5488, 5491,
5499, 5500, 5506, 5508, 5516, 5517, 5519, 5532, 5533, 5542, 5557, 5558,
5560, 5567, 5568, 5576, 5582, 5583, 5584, 5606, J's slices 5607 and
5609, and K's once filed). Board J's developer card (spirit-body hook,
nature-spirit arrival and end) is J1's, not this board's. The rest of
Beast Mastery and pets, boards M to P (31): M pounces 7, N strikes 7,
O shouts and stances 10, P skills 7; Viper's Nest is board I's. Also
out: the stag figure, its bob, wisp, health bar and range ring, the
pets' own figures, the status icons, the degeneration arrows, the
condition cues, the death pose, the cast glow and the floats
themselves, a ring for Edge of Extinction, the aura walk (J declined
it), sound, mechanics and game code.
