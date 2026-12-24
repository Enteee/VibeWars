# The strikes: signature study (Ranger slice, board N)

Part of #5273. Board N of the Ranger's line: the seven Beast Mastery pet
attacks that are not a Pounce or a Lunge, four Strikes, a Bite, a
Mauling and an Assault. Brutal Strike, Maiming Strike, Poisonous Bite,
Bestial Mauling, Scavenger Strike, Ferocious Strike and Melandru's
Assault. The board is
[`5273-steel-strikes-study.png`](5273-steel-strikes-study.png), drawn by
`scripts/assets/5273-steel-strikes-study.mjs` from
`scripts/assets/steel-strike-vocab.mjs`. That vocabulary stacks on board
M's `steel-pounce-vocab.mjs`, through it on board L's
`steel-season-vocab.mjs` and boards A to K, down to
`steel-study-vocab.mjs`. The doc is the reasoning and the renderer notes.

**This board is board M's second half.** The delivery is the same: the
Ranger arms the attack, which sends nothing, and the pet lands it in its
own message. So the board inherits board M's "For the renderer" whole
([`5273-steel-pounces-study.md`](5273-steel-pounces-study.md), lines
312-457) and re-checks only what is new: two blows that pay the Ranger,
who is in no hit, and one that splashes onto other foes. It borrows
board A's bar-line rule and its barb's dust
([`5273-steel-arrows-study.md`](5273-steel-arrows-study.md), lines
49-56), board B's daze stars
([`5273-steel-interrupts-study.md`](5273-steel-interrupts-study.md),
lines 45-49) and board H's venom burst
([`5273-steel-venoms-study.md`](5273-steel-venoms-study.md), lines
59-62). It adds **one idea across all seven: the beast tears.** The mark
is the pet's blow struck where the foe stands, a short bold tawny tear
that opens on the foe's near rim and closes, with no travel. Where board
M's spring arrives (an arch from above, a wedge from the side), board
N's strike is already there. Each rider is one bold thing added at the
tear. It is neutral: both sides see the same. The standing look is
nothing (a pet attack leaves nothing behind), and the payoff is the
landing, only when its own message says the blow hit.

The seven are every skill in `catalog/ranger.ts` with
`type: "pet-attack"` (listed in `NON_ATTACK`, `catalog/ranger.ts:39`)
whose name is a Strike, a Bite, a Mauling or an Assault. The file holds
exactly 14 pet attacks, all top-level
`attributeId: "ranger.beast-mastery"`; board M took the seven named a
Pounce or a Lunge. Each of the seven is `target: "companion"`,
`attack: undefined`, its blow in a `petAttack` block
(`catalog.test.ts:735`): `activationSeconds: 0`, `range: AREA_EARSHOT`
(350, `distances.ts:35`), `weaponDamage: 1`, `strikes: 1`, no
`damageType` (the pet's own, the Wolf's slashing,
`catalog/shared.ts:272-287`). Unlike board M's they differ in cost and
recharge: 10 Energy and 5 s for Brutal Strike, Maiming Strike and
Melandru's Assault; 5 Energy for the rest, recharge 7 s (Poisonous
Bite), 8 s (Ferocious Strike) or 10 s (Bestial Mauling, Scavenger
Strike). None carries a status of its own, and none is signed in
`apps/web/src/render/signatures/ranger.ts`.

| Skill                    | Catalog (`ranger.ts`)                                                                                                   | What the frame carries                                                                                                                       |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Brutal Strike            | `:937`; 10e (`:946`), 5 s (`:949`); +29 (`:959`); below half Health +29 more (`:960-963`); `effects: []` (`:979`)       | one hit on the foe with `damage`, nothing else (`pet-attacks.test.ts:128`); the bonus is an amount, the foe's Health the bar's               |
| Maiming Strike           | `:982`; 10e (`:991`), 5 s (`:994`); +17 (`:1003`); Crippled 12.6 s (`:1022-1030`)                                       | `damage`, and `applied` includes `crippled` on every landed hit (`pet-attacks.test.ts:158`)                                                  |
| Poisonous Bite           | `:2644`; 5e (`:2653`), 7 s (`:2656`); no bonus (`:2663`); Poison 17 s (`:2682-2690`)                                    | `damage`, and `applied` includes `poison` on every landed hit (`ranger-staples.test.ts:1495`)                                                |
| Bestial Mauling          | `:4580`; 5e (`:4589`), 10 s (`:4592`); +17 (`:4599`); a knocked-down foe: Dazed 8.8 s (`:4619-4633`)                    | `damage`; `applied` includes `dazed` only on a foe already knocked down (`pets-2.test.ts:319`)                                               |
| Scavenger Strike         | `:5105`; 5e (`:5114`), 10 s (`:5117`); +22 (`:5124`); a foe with a condition: owner +12.6 Energy (`:5143-5155`)         | `damage` on the foe and nothing else of ours (`mechanics-pets-3.test.ts:149`); the Energy is off the frame                                   |
| Ferocious Strike (elite) | `:5158`; elite (`:5162`); 5e (`:5167`), 8 s (`:5170`); +25 (`:5177`); owner +8.6 Energy, +1 adrenaline (`:5196-5203`)   | `damage` and nothing else (`mechanics-pets-3.test.ts:161`; on a block neither gain, `:170`); no elite sigil                                  |
| Melandru's Assault       | `:5206`; 10e (`:5215`), 5 s (`:5218`); +17 (`:5225`); enchanted +29 (`:5226-5229`); enchanted: splash 29 (`:5248-5270`) | `damage` on the foe, and one more hit with `damage` per adjacent foe, only if the foe was enchanted (`mechanics-pets-3.test.ts:193`, `:200`) |

## Family language

- **One tear, no way in.** One bold tawny silhouette per landing, drawn
  entirely at the foe, inside r+8 and under the foe's bar line: a short
  ragged rent, tawny lips round a dark split, its edges jagged (the two
  lips zig out of step) and two torn flaps flaring off each lip. It is
  about 22 u long, upright and leaning a little toward the pet, centred
  on the near rim at chest height (r-4 in, 3 u up), its top about 13 u
  above the foe's centre. 300 ms: it opens over 90 ms, holds, and closes
  from 180 ms. Nothing travels, no arc, no dust: the rent is already on
  the rim on the first frame. All seven; Ferocious Strike's is a sixth
  longer, a third broader with longer flaps, under a gold rim.
- **The near side: kept, as board M's.** Read once, on the first frame,
  from `hits[0].at` against `casterFeet` (the pet's feet), x only, west
  or east; a pet straight north or south, or gone, counts as west. The
  tear does not travel, so the side is not there to show a way in. It is
  kept for two reasons: the rent has a lean and sits on one rim, and the
  near rim keeps it off the foe's middle and top, where the condition
  cues (`body-conditions.ts`) and the daze stars sit; and it says which
  side the blow came from, at no cost, with board M's own rule. A tear
  on no side would sit on the chest, over the cues. Nothing is drawn at
  the pet, and nothing follows it.
- **On a lying foe** the tear lies lower and shorter (seven tenths, its
  centre 6 u lower, r-5 in), where the lying figure's chest is. The
  renderer already makes a lying body's `tall` shorter (`figureTall`,
  `arena-snapshot.ts:1194-1198`); the tear reads the hit's `tall` once,
  on its first frame, and never again: it is never re-timed to the pose,
  and keys on nothing but the hit. Any of the seven may land on a lying
  foe; Bestial Mauling's rider pays only there.
- **What the board promises at game zoom.** The epic has learnt that
  per-skill detail 2 to 3 px across does not read in game. At range the
  seven say one thing, shared with board M, **the pet's skill landed**,
  tawny on the foe's near rim; and **strike against spring** by
  silhouette: the still upright rent against M's tall arch and flat
  wedge (row 9, first panel). Up close the rider: the dust, the drops,
  the stars, the spread, the gold rim. Brutal Strike and Scavenger
  Strike are not told apart at all, and need not be: the icon and the
  owner's bar say which.
- **The riders**, one bold thing each at the tear, each keyed on its
  own field and drawn on the hit that carries it, each borrowed whole:
  - **the hobble**, on `applied` including `crippled` (Maiming Strike):
    board A's barb's three dust puffs in the renderer's dust colour,
    behind the feet on the far side from the pet, no shaft and no barbs
    (no arrow flew), 400 ms, then the renderer's Crippled dust. Never
    board I's jaw. The puffs are placed, not scattered, trailing off the
    far lower rim with a dark under-edge so they clear the figure;
  - **the venom**, on `applied` including `poison` (Poisonous Bite):
    board H's burst without its gold ring (the ring was Poison Arrow's
    elite), a green bead in the split and three drops thrown out of the
    rent toward the pet's side, the middle one farthest, 500 ms, in the
    poisoned cue's green `#b4d62c` edged `#4f6a14`, then the renderer's
    bubbles. No fangs, no jaw;
  - **the daze**, on `applied` including `dazed` (Bestial Mauling):
    board B's three daze stars thrown from the rent up to the head (from
    the chest, as B's are on a hit with no interrupt), 400 ms, then the
    renderer's two Dazed sparks;
  - **the spread**, on each later hit with `damage` (Melandru's
    Assault's splash): a tear at 0.62 on that foe's rim facing
    `hits[0]`, its side read once from its own `at` against
    `hits[0].at`, x only. No thread, no ring, nothing between the
    bodies: each mark inside its own body's r+8;
  - **Brutal, Scavenger and Ferocious Strike** have none: the tear alone,
    Ferocious's heavier and gold-rimmed.
- **Colour.** Board M's tawny `#ec9446`, lit `#ffd59e`, dark outline
  `#4e2a10`; never board L's paw tawny `#c08a4a`, never the attack
  star's gold `#ffd23d`, never the pet's own fur `#8a7360`. The split is
  the dark outline colour. The elite rim `#d4a72c` on Ferocious Strike
  and nowhere else on board N. The riders keep their boards' colours:
  dust `#c9b48a`, venom `#b4d62c`, daze `#fff3b0` with iron rims.

### Beside boards A to M

Board M owns the spring: the pounce's arch from above with its dust, the
lunge's flat wedge driven in from the side. Board N's tear arrives from
nowhere and goes nowhere: upright where the lunge is flat, still where
the pounce travels, no dust where the pounce has it. Board A owns the
arrow and the strike, the gold star and a stuck shaft; board N borrows
only its barb's dust. Board B's daze leaves a pin with a shaft; board N
throws the same stars from a rent. Board H's burst carries a star, a
shaft and a gold ring; board N keeps only the drops. Board I's trap jaw
and board K's Famine are jaws: board N has no jaws and no teeth, the
Bite included. Board L's beast's marks lie on the ground (the paw, three
red rakes, two crossed bones); board N's tear stands in the air on the
rim, one rent, never three, never clawed. Boards O and P inherit this
board's and M's "For the renderer".

## The seven

Each skill's row is four panels: the landing, the rider on its own
field, the other read, and the edge. The arming is board M's (row 1 of
its board) and is not drawn again: it sends nothing.

### Brutal Strike

The tear alone. On a foe below half Health the bonus is folded into the
blow's one damage event: an amount, and the foe's Health is not on
`ImpactHit`; the bar is the renderer's. So the same tear: no bigger rent
for a bigger hit, nothing reads the bar to choose a look. A kill:
`dead` and `death` on the hit, the renderer's death pose and float, the
tear plays its 300 ms on the falling body. A miss or a block is
`attack-missed` or `attack-blocked` with no hit: nothing of ours, the
renderer's guard beat.

### Maiming Strike

The tear and the hobble on `applied` including `crippled`, a plain
`applied` (Crippled is no skill's own status, `ON_BODY_SKILL`,
`skill-signatures.ts:821-836`; `combat-feedback.ts:409-411`), never
`marked`. Then the renderer's Crippled dust is the whole read; the
12.6 s is an amount. On a foe already Crippled by another's skill the
dust plays again: the server sends `status-applied` all the same (see
"Conditions that do not stick" below). On an invulnerable foe nothing of
ours plays: the blow sends `invulnerable`, not `damage`.

### Poisonous Bite

The tear and the venom on `applied` including `poison`. The drops are
thrown sideways, off the flanks, so they never sit where the renderer's
bubbles will (the upper flanks). On a foe already Poisoned by board H's
Poison Arrow, the venom plays again beside the bubbles: two messages,
two marks, never joined. Against board H in its own board: Poison
Arrow's burst is a gold attack star, a stuck shaft, a gold elite ring
and four drops; board N's is a tawny rent and three drops.

### Bestial Mauling

On a standing foe, `damage` alone: the tear alone. Knocked down is not
on the hit, and nothing on the frame says the Mauling was wasted. On a
lying foe, `applied` includes `dazed`: the low tear and the daze stars.
No `interrupted` is expected and none is keyed: applying Dazed
interrupts a spell (`effects.ts:1665-1667`), but a knocked-down foe's
cast was already cut by the knockdown.

**After board M's pounce** (row 4's third and fourth panels): a
knockdown pounce, then a Mauling on the lying foe, are two messages. The
first is M's: the arc, the dust and the knock ring under the lying pose,
500 ms. The second, when the pet's next blow lands with the Mauling (an
armed attack rides the pet's next melee blow, at least one attack
interval later), is N's: the low tear and the daze stars over the same
lying body; M's ring is spent by then. They sit together on one body
without being joined: the daze keys on `applied` `dazed` alone, never on
the knockdown that made it possible, M's or anyone's, and nothing waits
for the other.

### Scavenger Strike

The tear alone. On the frame it is Brutal Strike's twin: one hit with
`damage` and nothing else of ours. The condition the server tested is
not on the frame; the Ranger's Energy is off it (see below). One look,
as board M's Bestial and Savage Pounce and board B's Savage and
Distracting Shot: only `skillId` tells them apart.

### Ferocious Strike (elite)

The tear alone, heavier, gold-rimmed. No elite sigil plays, because
`eliteCastsIn` reads only `skill-used` (`elite-moments.ts:83`), which a
pet attack never sends: the gold rim is the elite's only read. The
Ranger's Energy is off the frame and the adrenaline is never sent. A
block or a miss gives neither gain and makes no hit: nothing of ours.

### Melandru's Assault

On a foe wearing no enchantment, or with nobody adjacent, the frame is
the foe's hit alone (`mechanics-pets-3.test.ts:200`): the tear alone. On
an enchanted foe, each foe adjacent to it takes a splash, one more hit
with `damage` after `hits[0]`, nearest first, the foe itself excluded:
each gets the spread. The enchantment is not on the frame; the +29 and
the 29 are amounts. Row 7's fourth panel sets the spread against the
Warrior's Triple Chop fan (`5273-steel-sweeps-study.md`): one steel
swing opened across the bodies from the Warrior's shoulder, where the
spread is tawny, a tear on each body and nothing between them.

## Decisions on the open points

- **The seven, the rule and the O and P line: confirmed.** Every
  `type: "pet-attack"` not named a Pounce or a Lunge, exactly seven, is
  board N; the split is by name, as board L's issue set it and board M
  confirmed. Of the file's 40 Beast Mastery skills: 8 rituals (L),
  Viper's Nest (I), 7 pounces (M), 7 strikes (N), 17 for O and P.
- **One family mark for all seven, the tear**; no second way in. A
  heavier "maul" for Bestial Mauling and Melandru's Assault would be a
  per-skill shape that does not read at 1 px/u, and the board's job at
  range is strike against spring, which one still rent does. Their
  riders tell them apart up close.
- **The near side: kept, read once from `casterFeet`, x only**, as
  board M's (above): the tear has a lean and a rim, and the near rim
  keeps it off the cues.
- **Brutal Strike and Scavenger Strike: one look, twins on the frame**,
  told apart by the icon and the bar.
- **The Ranger's pay: cut, named.** Scavenger's and Ferocious's Energy
  and Ferocious's adrenaline are not on the frame (For the renderer).
  Nothing of ours shows them; the Ranger's Energy bar is the renderer's.
- **Melandru's spread: a smaller tear on each later hit with `damage`**,
  no thread, no ring. A ground ripple out to `AREA_ADJACENT` (40 u from
  the foe's centre) would pass r+8 of the foe and run under the
  neighbours' feet, and it would draw a splash where there may be
  nobody: the spread draws only where a hit is.
- **Does a splash into a knot stay readable? Yes.** The splash reaches
  only foes within 40 u of the first (`AREA_ADJACENT`, `distances.ts:18`),
  so a handful at the very worst; each small tear sits on its own body,
  faces the big one and closes in 300 ms, and nothing is drawn in the
  gaps for the bodies to crowd (row 7, third panel; row 8, the stack).
- **The riders borrowed whole**: board A's barb's dust for Crippled,
  board H's venom for Poison, board B's daze stars for Dazed. Each is
  that board's own handover into the renderer's cue, so a Crippled,
  Poisoned or Dazed foe reads the same whoever gave it.
- **One slice of seven, N1, with no developer card ahead of it.**

## Reads apart

Row 9 of the board, at 1 px/u.

- **The seven against each other**, silhouette first: all one tear, so
  the riders tell them apart up close (the dust, the drops, the stars on
  a lying body, the spread, the gold rim), and the twins not at all.
- **Against board M's spring, above all**: M's pounce is a tall arch
  onto the rim with dust under it, M's lunge a long flat wedge with
  three ticks. The tear is short, upright, still and dustless: a strike
  is not a lunge.
- **Against the pet's plain blow**: the renderer's swing arc, round and
  team-coloured, at the pet (`swingFlashFor`, `combat-feedback.ts:581`,
  the check at `:586`). A pet attack gets none; the tear is at the foe,
  in tawny.
- **Against the generic burst** it replaces (`impactsFor`,
  `body-impacts.ts:82`, `shape: "burst"` at `:144`): the burst is round
  and type-coloured; the tear is a long ragged rent on one rim, never
  round.
- **Against the Warrior's and the Ranger's attack skills**: the steel
  slash, chop or smash with the gold star at the chest, board A's star
  and stuck shaft. Board N has neither star nor shaft.
- **Against board L**: the paw, the three red rakes and the crossed
  bones all lie on the ground; the tear stands on the rim, one rent,
  never three-pronged or clawed.
- **Against board K's Famine and board I's trap jaw**: two grey jaws at
  the feet, two steel jaws on the legs. No jaws and no teeth on board N.
- **Against the minion blows and the Dark bite**: a minion's feed is a
  maroon thread from the wound, the Dark bite a hex mark's; neither is
  tawny or a rent, and `minionBlowOf` reads only `cause: "weapon"`
  (`minion-blows.ts:113`).
- **Against board A's barb, board H's venom and board B's daze in their
  own boards**: each comes with its arrow (the barbed low strike, the
  burst's star, shaft and ring, the pin's shaft). Board N keeps only the
  dust, the drops and the stars, beside a tawny rent.
- **Against the Warrior's cleaves for Melandru's spread**: a cleave or a
  fan is one steel swing across the bodies; the spread is a tear on
  each body and nothing between.
- **Against the renderer's condition cues and knockdown pose**: the
  hobble, the venom and the daze each hand over to the Crippled dust,
  the poison bubbles and the Dazed sparks after 400 to 500 ms; the
  lying pose is the renderer's, and the low tear sits on it.

## What both sides see

The same thing. The landing is neutral and nothing in it is hidden: the
pet's message goes to every client and the art keys only on its hits.
The pet's ears carry its team; nothing of ours does.

## The stack

Row 8's fourth panel. A Maiming Strike on a foe already Crippled,
Bleeding and lying from another's skill: the low tear and the hobble
again, over the renderer's lying pose, drops and dust. A Poisonous Bite
on a foe board H's arrow Poisoned: the venom again beside the bubbles. A
Melandru's Assault into a knot of three foes, one of them already marked
by board L's rakes: the rakes stay on the ground, the small tear stands
in the air on that foe's rim. Frequency: one landing per armed blow.
Brutal Strike, Maiming Strike and Melandru's Assault recharge in 5 s and
a second arming only replaces the first (`#armPetAttack`,
`simulation.ts:4368`, the replace at `:4385`), so still one mark per
blow on one foe, plus at most a few spread marks on Melandru's.

## Floors

Row 8: the study floor and the Training Ground; the Isle's wet sand and
the Frozen's snow; the Heavenly's marble and the study floor. The tawny
lips are bright on the dark floors and the dark split and outline are a
second edge; on pale floors the tear reads on that split first. The
hobble's dust loses value on pale ground, as board A's did, and holds by
its dark under-edge; the venom holds by its dark edge; the daze stars by
their iron rims. The gold rim is thin on cream; the broader rent carries
the elite read there. The pet and the foe stand on one floor at a melee
blow; the splash reaches only foes inside the area on the foe's floors
(`inArea`, `effects.ts:1768`); each mark lies on its own body's layer,
the hobble's dust on that deck.

## Reduced motion

Each landing one held frame: the tear open on the near rim, the rider
beside it. The dust behind the feet; the heavy gold-rimmed rent with its
three drops; the low tear on a lying foe with the stars up to the head;
the big tear and the small one facing it. Nothing travels, nothing opens
or closes, nothing pulses.

## For the renderer

Board M's notes (`5273-steel-pounces-study.md:312-457`) hold whole: the
arming sends nothing, the landing is the pet's message, where it is
drawn, the pet's body, what plays today, the knockdown, how the art sits
on the renderer's. Re-checked against `origin/main` c98ef131a5 on
2026-12-21: `packages/game-core/src/skills/catalog/ranger.ts`,
`skills/weapon-attack.ts`, `skills/effects.ts`, `match/simulation.ts`,
`packages/game-session/src/wire.ts`, and
`apps/web/src/render/combat-feedback.ts`, `skill-signatures.ts`,
`arena-scene.ts`, `arena-snapshot.ts`, `body-impacts.ts`,
`elite-moments.ts`, `minion-blows.ts`, `body-conditions.ts`,
`steel-arrows.ts`.

- **The seven are signed nowhere yet**: none in `signatures/ranger.ts`,
  nor in the open Ranger slices.
- **The delivery is board M's.** `#armPetAttack`
  (`simulation.ts:4368`) sets `armedAttack` (`:4385`) and logs an entry
  with `events: []` (`:4407`), which `wireCombat` drops
  (`wire.ts:492-498`). The pet's next melee blow carries the skill
  (`simulation.ts:9739-9742`) through `#landArmedAttack` (`:9769`) and
  `resolveAttackSkill` (`weapon-attack.ts:1603`), logged with
  `cause: "skill"`, `sourceId` the pet, no `area` (`simulation.ts:9788`).
  A blow cancelled as it began spends the arming with no message
  (`:9725-9727`). No `skill-used`, so no hit is `targeted`
  (`combat-feedback.ts:443-456`). `ImpactFrame.at` is `hits[0]`'s feet,
  `caster` the pet's hand (`CASTER_HAND`, `arena-scene.ts:835`),
  `casterFeet` its feet (`strikeFrame`, `arena-scene.ts:5294`, the
  frame at `:5350-5357`).
- **The Ranger's pay is off the frame.** Scavenger's and Ferocious's
  `energy-gain` go to the owner (`recipient: "owner"`, `livingOwnerOf`,
  `effects.ts:2245-2247`). The event goes on the wire (`wire.ts:533`),
  but `signatureStrikeOf` (`combat-feedback.ts:320`) sets `energy` only
  for the caster, here the pet (`:419-420`), and counts another body's
  gain only on a body the strike already touched, never making a hit of
  it (`:424-426`, `:481-486`). The Ranger is never touched, so neither
  `frame.energy` nor any hit's `energyGained` says the Ranger was paid.
  Ferocious's `adrenaline-gained` (`effects.ts:2313-2318`) is never sent
  (`wire.ts:481-483`). **Cut, named.**
- **Melandru's splash.** Its `if` on an enchanted foe adds a `splash`
  of `damage` round the foe (`splashesAroundTarget`,
  `effects.ts:1729-1731`; `splashTargets`, `:1744`): `hits: "foes"`,
  radius `AREA_ADJACENT` (= `RANGE_MELEE`, 40, `distances.ts:18`), the
  foe excluded (no `includesCentre`, `:1766`), on the foe's floors
  (`inArea`, `:1768`), nearest first (`:1780`). The effects land after
  the blow (`weapon-attack.ts:1793`, after the strike loop at `:1708`), so on
  the client each splashed foe is one more hit with `damage` after
  `hits[0]`. The foe's own +29 is folded into its one blow
  (`settleBlow`, `weapon-attack.ts:693`, the bonuses at `:699-710`).
- **Which body is which.** The foe is `hits[0]`; the spread draws on
  every later hit with `damage`. **Can anything else in the pet's
  message make a later hit with `damage`? Not on main.** The pet's
  weapon has no `onHit` (`catalog/shared.ts:287`) and no mods; a
  status rider's damage goes to `fired`, a trigger logged as its own
  entry (`attackHitRiders`, `weapon-attack.ts:913`;
  `#logFired`, `simulation.ts:9800`); a reflection (Reversal of Damage)
  is dealt when the tick drains (`reflectNext`, `effects.ts:600`), not
  in this entry. So the spread needs no body check. **One exception,
  named:** a pet under Calculated Risk (`statuses/mesmer.ts:1213`) can
  have its blow backfire (`backfires`, `weapon-attack.ts:862`): the pet
  takes the `damage`, the foe none, and `attack-backfired` follows
  (`:819-823`). Then `hits[0]` is the pet, and the tear plays on the
  pet; the foe still counts as hit, so its riders and Melandru's splash
  still land, each on its own hit. The tear on the pet is true to the
  frame (the blow struck the pet), and the renderer's backfire beat
  (`addBackfires`, `combat-feedback.ts:733-735`) plays with it. Keeping
  the tear off the pet would need a backfire flag on the frame, a client
  card; not asked for, rare, and nothing on the board depends on it.
  Never key on a body being a pet, nor on `casterId` against hit
  positions.
- **The conditions are plain `applied`.** Crippled, Poison and Dazed
  have no `onBody` (`ON_BODY_SKILL`, `skill-signatures.ts:821-836`), so
  each is a plain `applied` on the foe's hit (`combat-feedback.ts:368`,
  `:409-411`, `:497-502`), never `marked`.
- **Conditions that do not stick.** An invulnerable foe refuses the
  condition with `invulnerable` (`effects.ts:1427-1429`, `:1644-1647`),
  but it refuses the blow first: `applyDamage` sends `invulnerable`, not
  `damage` (`effects.ts:457-460`). So there is no hit with `damage` and
  nothing of ours plays at all; there is no case on main where the tear
  lands and a condition is refused. A condition `statuses.apply` turns
  down (`effects.ts:1432-1436` returns 0, not `undefined`) still sends
  `status-applied` (`:1653-1659`): the rider plays on a re-applied
  Crippled or Poison too. The rider keys on `applied` only, whatever the
  cause. A blow the flat cuts took to 0 is still a `damage` event
  (`effects.ts:463-466`): the tear plays.
- **The daze and the knockdown.** `dazed` in `applied` only on a lying
  foe; none of the seven sends `knocked`. Applying Dazed interrupts a
  spell (`effects.ts:1665-1667`), but a lying foe's cast is already cut:
  no `interrupted` expected, none keyed. The lying pose is the
  renderer's (`knockdownRemaining`, `arena-snapshot.ts:172`), and the
  hit's `tall` is already the lying figure's (`bodyTall`,
  `arena-snapshot.ts:1183-1185`; `figureTall`, `:1194-1198`): the tear
  reads it once, on its first frame.
- **Snapshot fields that tempt.** `ImpactHit.enchantments` and
  `firstCondition` (`skill-signatures.ts:333`, `:339`) are read from the
  snapshot once as the strike reaches the client, after the blow. They
  look like Melandru's enchantment and Scavenger's condition but are not
  the state the server tested. **No look keys on them**: no "fed" look on
  `firstCondition`, no "enchanted" look on `enchantments > 0`.
- **The gold star and the burst.** A signed pet attack replaces the
  generic burst and keeps nothing under it; only `type: "attack"` keeps
  the star (`combat-feedback.ts:802-804`, #5451). The tear carries the
  hit alone. No swing arc (`swingFlashFor`, `:581`, the check at
  `:586`), no elite sigil (`elite-moments.ts:83`), not a minion blow
  (`minion-blows.ts:113`).
- **The hook.** Every beat keys on fields `signatureStrikeOf` already
  builds, through the existing `impact` hook
  (`skill-signatures.ts:646`) keyed on `skillId`: the tear on `hits[0]`
  with `damage`; the hobble, the venom and the daze on `applied`
  including `crippled`, `poison` or `dazed`, each on the hit that
  carries it; the spread on each later hit with `damage`. **No developer
  card.**
- **Misses and blocks.** No hit, nothing of ours; the renderer's guard
  beats (`combat-feedback.ts:713-722`). That stays so.
- **How the art sits on the renderer's.** The tear, the venom and the
  daze are air parts over the foe; the hobble's dust a ground part under
  it. The pet's figure, the foe's figure, the lying and death poses, the
  condition cues, the guard beats, the bars and the floats are the
  renderer's and stay on top or untouched; nothing repaints them.
- **Nothing reaches r+8 over a body, nor above the bar line**
  (`OVER_HEAD`, `steel-arrows.ts:80`; the line at `:315`): every point of
  the tear, the venom and the hobble is clamped inside r+8 of the foe's
  centre, the tear's top about 13 u up; the daze stars rise to the head
  and stay under the bar band; each spread inside its own foe's r+8.
- **Amounts never drive a look**: no bonus damage, no Brutal Strike
  low-health bonus, no Melandru's enchanted bonus or splash amount, no
  Energy or adrenaline gained, no condition duration, no
  `armedAttack.endsAt`.
- **No client timing heuristic.** The landing is never paired with the
  arming nor with the owner's recharge; the daze is never paired with
  the knockdown that made it possible; the Ranger's Energy bar rising is
  never paired with Scavenger's or Ferocious's landing; the side and
  `tall` are read once and never followed.
- **`casterBounds`** (#5403, `skill-signatures.ts:443`): none. The
  caster is the pet and nothing is drawn at it, as board M.

### Gaps, named

- **The Ranger's Energy (Scavenger, Ferocious):** would need the frame
  to make a hit of, or carry a field for, an `energy-gain` on an
  untouched body (a client card, `combat-feedback.ts:424-426`,
  `:481-486`), and its art would sit on a Ranger up to 350 away, the
  thread board M cut. Cut.
- **Ferocious's adrenaline:** never sent (`wire.ts:481-483`); it would
  need a wire field, which a study never adds. Cut.
- **The tear on a backfired blow:** plays on the pet, `hits[0]`. Keeping
  it off would need a backfire flag on the frame. Not asked for.
- **Knocked down, enchanted, a foe's condition, below half Health:** the
  states behind the riders and bonuses are not on the frame. Not a gap:
  the riders key on the result, the bonuses are amounts.
- **The gold star and the elite sigil:** as board M, not asked for.

### Slice cut

- **N1, all seven:** one `impact` hook per skill id, one family mark
  (the tear, heavy for Ferocious Strike), one rider kit borrowed whole
  (board A's dust, board H's drops, board B's stars) plus the spread,
  keyed as above. **No developer card ahead of it**; nothing it draws
  needs data the client lacks. The backfire case is named, not a card.

## Out of scope

Boards A to M and their slices (issues 5464, 5472, 5474, 5488, 5491,
5499, 5500, 5506, 5508, 5516, 5517, 5519, 5532, 5533, 5542, 5557, 5558,
5560, 5567, 5568, 5576, 5582, 5583, 5584, 5606, 5607, 5609, 5622, 5623,
5624, 5631, 5632, 5634, and M's slice once filed). Board M's seven
pounces and lunges. The rest of Beast Mastery and pets, boards O and P
(17): O shouts and stances 10, Call of Haste (`:1084`), Call of
Protection (`:1111`), Symbiotic Bond (`:1140`), Otyugh's Cry (`:4345`),
Predatory Bond (`:4372`), Strike as One (elite, `:4947`), Run as One
(`:4496`), Heket's Rampage (`:4637`), Tiger's Fury (`:5890`), Bestial
Fury (`:6223`); P skills 7, Charm Animal (`:856`), Comfort Animal
(`:884`), Revive Animal (`:1176`), Companionship (`:4407`), Rampage as
One (elite, `:4460`), Heal as One (elite, `:5326`), Feral Aggression
(`:6369`). Viper's Nest is board I's; the eight rituals are board L's.
Also out: the Ranger's Energy and adrenaline and the owner's skill bar,
the pet's figure, its poses, ears and any attack pose, the party
window's armed icon, the swing arc of the pet's plain blow, the generic
burst and star themselves, the knockdown pose, the condition cues, the
guard beats, the floats, the death pose, sound (`cast-motif-attack`,
`audio/combat-sounds.ts:554`), mechanics and game code.
