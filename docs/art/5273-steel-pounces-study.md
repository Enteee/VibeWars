# The pounces: signature study (Ranger slice, board M)

Part of #5273. Board M of the Ranger's line: the seven Beast Mastery pet
attacks named a Pounce or a Lunge, four that spring on the foe and three
that drive into it. Pounce, Bestial Pounce, Savage Pounce, Predator's
Pounce, Feral Lunge, Disrupting Lunge and Enraged Lunge. The board is
[`5273-steel-pounces-study.png`](5273-steel-pounces-study.png), drawn by
`scripts/assets/5273-steel-pounces-study.mjs` from
`scripts/assets/steel-pounce-vocab.mjs`. That vocabulary stacks on board
L's `steel-season-vocab.mjs`, through it on board K's
`steel-wind-vocab.mjs` and board J's `steel-ritual-vocab.mjs`, and on
boards A to I, down to `steel-study-vocab.mjs`. The doc is the reasoning
and the renderer notes.

**This is the first Ranger board whose art is made by a body that is not
the Ranger.** A pet attack is armed by the Ranger and landed by the pet,
and only the landing reaches the client. The board borrows board A's
strike and bar-line rule
([`5273-steel-arrows-study.md`](5273-steel-arrows-study.md)), board B's
pin and the renderer's lock pane
([`5273-steel-interrupts-study.md`](5273-steel-interrupts-study.md)),
board I's bleed ([`5273-steel-traps-study.md`](5273-steel-traps-study.md)),
the shared kit's knockdown weight, the `slam`
(`steel-study-vocab.mjs:260-274`), and, for the reads apart, board K's
Famine bite ([`5273-steel-winds-study.md`](5273-steel-winds-study.md))
and board L's paw, rakes and bones
([`5273-steel-seasons-study.md`](5273-steel-seasons-study.md)). It adds
**one idea across all seven: the beast springs.** The mark is the pet's
blow arriving on the foe, a short bold tawny spring that lands on the
foe's near rim. A Pounce comes down from above in an arc; a Lunge drives
in low and straight. Each rider is one bold thing added at the landing.
It is neutral: both sides see the same. The standing look is nothing (a
pet attack leaves nothing behind), and the payoff is the landing, only
when its own message says the blow hit.

The seven are every skill in `catalog/ranger.ts` with
`type: "pet-attack"` (listed in `NON_ATTACK`, `catalog/ranger.ts:39`)
whose name is a Pounce or a Lunge. The file holds exactly 14 pet
attacks, all top-level `attributeId: "ranger.beast-mastery"`; the other
seven, a Strike, a Bite, a Mauling or an Assault, are board N's. Each of the seven is
`target: "companion"`, `attack: undefined`, its blow in a `petAttack`
block (`catalog.test.ts:735`): 5 Energy, `activationSeconds: 0`,
`range: AREA_EARSHOT` (350, `distances.ts:35`), `weaponDamage: 1`,
`strikes: 1`, no `damageType` (the pet's own, the Wolf's slashing,
`catalog/shared.ts:272-300`), recharge 10 s, except Predator's Pounce and
Enraged Lunge, 5 s. None carries a status of its own, and none is signed
in `apps/web/src/render/signatures/ranger.ts`.

| Skill                 | Catalog (`ranger.ts`)                                                                                    | What the frame carries                                                                                                          |
| --------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Pounce                | `:2490`; +17 (`:2511`); `target-moving`: knockdown (`:2529-2535`)                                        | one hit on the foe with `damage`; `knocked` only if the foe was moving (`ranger-staples.test.ts:1473`)                          |
| Bestial Pounce        | `:2538`; +17 (`:2559`); `target-casting` a spell: knockdown (`:2578-2584`)                               | `damage`; `knocked` only on a spell caster (`ranger-staples.test.ts:1483`); no `interrupted`                                    |
| Savage Pounce         | `:4532`; +17 (`:4551`); the same knockdown (`:4571-4577`)                                                | identical to Bestial Pounce in data and on the frame (`pets-2.test.ts:308`); only `skillId` differs                             |
| Predator's Pounce     | `:5056`; +29 (`:5075`); 5 s; heal 41 on the caster, the pet (`:5095-5101`)                               | `damage` on the foe, and a second hit on the pet with `healed` (`mechanics-pets-3.test.ts:139`)                                 |
| Feral Lunge           | `:2587`; +29 (`:2608`); `target-attacking`: Bleeding 21 s (`:2627-2641`)                                 | `damage`; `applied` includes `bleeding` only on a foe that was attacking (`ranger-staples.test.ts:1488`)                        |
| Disrupting Lunge      | `:1033`; +9.8 (`:1054`); interrupt a skill, disable it 20 s (`:1074-1077`)                               | `damage`; `interrupted` only on a foe using a skill, then `skill-disabled` (`pet-attacks.test.ts:171`); else `interrupt-missed` |
| Enraged Lunge (elite) | `:5274`; +19 per recharging Beast Mastery skill, at most 60 (`:5295-5304`); 5 s; `effects: []` (`:5323`) | `damage` and nothing else (`effects: []`, `:5323`); no elite sigil                                                              |

## Family language

- **One spring, two ways in.** One bold tawny silhouette per landing,
  drawn entirely at the foe, inside r+8 and under the foe's bar line:
  - the **pounce**, a short arched swoosh, the beast's back in flight. It
    rises off the foe's near side at r+7.5, arches up to about 15 u above
    the foe's centre (every point clamped inside r+8 of it) and comes down
    onto the near rim at mid height, the head blunt and the tail thinning
    behind it. Under the near feet a flat crescent of four pale dust
    puffs opens on the ground. 400 ms: the head runs the arc in 140 ms,
    the dust opens from 100 to 240 ms, the arc fades from 240 ms and the
    dust from 260 ms.
    Pounce, Bestial Pounce, Savage Pounce and Predator's Pounce;
  - the **lunge**, one long flat wedge, its notched back out at r+7.5 on
    the pet's side and its point driven straight into the near rim at
    belly height, to r-7, no arc, no dust. Three short lit ticks flare
    off the point. 350 ms: the point runs in over 90 ms, it fades from
    210 ms. Feral Lunge, Disrupting Lunge and, a third broader with
    longer ticks and a gold rim, Enraged Lunge.
- **The near side.** Read once, on the first frame, from `hits[0].at`
  against `casterFeet` (the pet's feet, `arena-scene.ts:5273`): x only,
  west or east. The pounce arches from the pet's side, the lunge drives
  from it. North and south are folded to west and east: an arch from the
  north would rise into the foe's bar band, one from the south would be
  buried under the body, and two mirrors keep the mark one fixed shape. A
  pet straight north or south of the foe, or gone (`casterFeet`
  undefined), counts as west, the lit side. Nothing is drawn at the pet,
  and nothing follows it if it walks on during the mark's life.
- **What the board promises at game zoom.** The epic has learnt that
  per-skill detail 2 to 3 px across does not read in game. At range the
  seven say one thing, **the pet's skill landed**, a tawny spring on the
  foe's near rim, and **pounce against lunge** by silhouette: the tall
  arch against the flat wedge (row 9, first panel). Up close the rider:
  the ring, the drops, the lick, the spark, the gold rim. The four
  pounces are not told apart at range, nor the three lunges, and need
  not be: the icon and the owner's bar say which.
- **The riders**, one bold thing each at the landing, each keyed on its
  own field:
  - the **knock ring**, on `knocked` (Pounce, Bestial Pounce, Savage
    Pounce, one look): the dust widened into one flat ring under the
    fallen body, r+1 to r+6.5 across, 500 ms, the renderer's lying pose
    sitting in it. The `slam`'s weight in dust: no iron band, no ticks;
  - the **lick**, on the pet's own hit with `healed` and no `damage`
    that is not `hits[0]` (Predator's Pounce): a short tawny tongue of
    light rising off the pet's back, flicked toward its head, a pale core
    in it, 400 ms, under the pet's bar and inside r+8 of it;
  - **board I's bleed**, on `applied` including `bleeding` (Feral
    Lunge): two drops falling off the jaw, 500 ms, beside the drive;
  - **board B's pin spark without its shaft**, on `interrupted`
    (Disrupting Lunge): the six-point spark and two thrown-back ticks at
    the near hand facing the pet; no arrow shaft (no arrow flew) and no
    gold star (B's star was the attack's);
  - **Enraged Lunge** has none: the drive alone, heavier, gold-rimmed.
- **Colour.** Tawny `#ec9446`, lit `#ffd59e`, dark outline `#4e2a10`: the
  pet's fur (`BEAST`, `#8a7360`, `stack-beasts.ts:33`) made bright and
  warm, never board L's paw tawny `#c08a4a`, never the attack star's gold
  `#ffd23d`. Dust `#d9c4a0` over `#5c4a32`. The lick `#ffb766` with a
  `#fff1d6` core. The elite rim `#d4a72c` on Enraged Lunge and nowhere
  else on board M.

### Beside boards A to L

Board A owns the arrow and the strike, the gold star and a stuck shaft;
a pet attack gets no star and fires no arrow. Board B's pin is a spark
with its shaft at the hand; board M's is the same spark without the
shaft, riding a tawny wedge. Board I's bleed is borrowed whole for Feral
Lunge. Board K's Famine is two grey jaws at the feet: board M has no
jaws, no teeth and no claws. Board L's beast's marks lie on the ground:
the paw at the attacker's lower rim, three red rakes, two crossed bones.
Board M's marks are in the air at the rim (the spring, the lick) with
one ground part each (the dust, the knock ring), and the only borrowed
ground mark is board L's paw in the Predatory Season panel. Boards N to
P (the rest of Beast Mastery) inherit this board's "For the renderer"
and must read apart from its spring: a Strike must not be a lunge.

## The seven

Each skill's row is four panels: the arming (nothing), the landing, the
rider on its own field, and the other read.

### Pounce

The pounce and its dust. On `knocked`, only when the foe was moving, the
knock ring. Moving is not on the frame and the bonus is an amount: the
ring keys on `knocked` alone. A miss (Blind) or a block is
`attack-missed` or `attack-blocked` with no hit, so nothing of ours
plays; the renderer's guard beat and float carry it, and the arming is
spent all the same (`pet-attacks.test.ts:228`). `blocked` counts only on
a body already touched (`combat-feedback.ts:411`): our spring never keys
on it.

### Bestial Pounce

The same pounce. On `knocked`, only on a foe casting a spell, the same
knock ring. A knockdown cancels the cast but is not an interrupt and
sends no `interrupted` (`knockDown`, `effects.ts:1205-1216`), so no pin
plays; the cast bar vanishing is the renderer's. A foe using a skill that
is not a spell takes the spring alone. The ring never keys on a cast bar
having been up when the message arrived: that would be a timing join.

### Savage Pounce

Bestial Pounce's twin in data and on the frame (`pets-2.test.ts:308`):
one look, as board B's Savage and Distracting Shot are
(`5273-steel-interrupts-study.md:163-165`). Its row shows the pounce
from the east, the mirror, and the twins side by side.

### Predator's Pounce

The pounce on the foe, `hits[0]`. The feed is the lick on the pet's own
hit, the one with `healed` and no `damage` that is not `hits[0]`. At full
Health the heal sends no event and the pet makes no hit (`applyHeal`,
`effects.ts:687-710`, no event at `:701-703`), so the pounce alone plays;
a miss or block heals nothing. `healedFor` is an amount. Under board L's
Predatory Season the same landed blow earns a second heal in a second
message (`ranger.predatory-season`, source the pet): L's paw presses at
the pet's lower rim, on the ground, under it; the lick rises off its
back, over it. Two places, two messages, never joined.

### Feral Lunge

The drive. On `applied` including `bleeding`, only on a foe that was
attacking, board I's bleed beside it, then the renderer's bleeding cue
(`body-conditions.ts`). A foe not attacking, or one already Bleeding
whose status is merely refreshed, takes the drive alone. The 21 s is an
amount.

### Disrupting Lunge

The drive. On `interrupted`, only on a foe using a skill, B's pin spark
without the shaft; then `skill-disabled`, which no hit counts and the
lock layer draws (`skill-locks.ts`). On a foe using nothing the message
carries `damage` and `interrupt-missed`: the drive plays alone and the
renderer's guard beat plays for the miss (`combat-feedback.ts:707-716`).
Its fourth panel is the foe's view: a foe's pet lunging on our caster,
the same drive and spark, the lock pane the renderer's, plain.

### Enraged Lunge (elite)

The drive alone, a third broader with longer ticks, under a gold rim.
The bonus, and the count of recharging skills it reads, never drive the
look: no bigger wedge for a bigger hit. No elite sigil plays, because
`eliteCastsIn` reads only `skill-used` (`elite-moments.ts:77-98`, the
check at `:83`), which a pet attack never sends: the gold rim is the
elite's only read. Its fourth panel is a kill: `dead` and `death` on the
hit, the renderer's death pose and float, the drive playing its 350 ms
over the falling body.

## Decisions on the open points

The architect's sign-off on #5634 took the card's recommendations on
every point; the code on main agrees with each.

- **The seven, the rule and the N to P line:** confirmed. Every
  `type: "pet-attack"` named a Pounce or a Lunge, exactly seven, is
  board M. Board N is the other seven pet attacks (Brutal Strike `:937`,
  Maiming Strike `:982`, Poisonous Bite `:2644`, Bestial Mauling
  `:4580`, Scavenger Strike `:5105`, Ferocious Strike `:5158`,
  Melandru's Assault `:5206`); O shouts and stances 10, P skills 7. Of
  the file's 40 Beast Mastery skills: 8 rituals (L), Viper's Nest (I), 7
  here, 24 for N to P.
- **The arming: cut, no readied look on the pet.** The arming sends
  nothing; the pet's `armedAttack` is a snapshot field the arena never
  receives, and carrying it there would show the foe's team what is
  armed. The party window already shows it to the party.
- **The spring: drawn entirely at the foe**, its side read once from
  `hits[0].at` against `casterFeet`, x only. No `casterBounds`.
- **The three knockdown pounces: one shared look**, told apart by the
  icon and the bar. Bestial and Savage are identical data; Pounce differs
  only by a condition not on the frame.
- **Predator's Pounce: the feed on the pet's hit with `healed`, not
  `hits[0]`**, drawn apart from board L's paw (over the back, not at the
  lower rim) and never joined to it.
- **The gold star: the spring alone.** A signed pet attack loses the
  generic burst and gets no star (`combat-feedback.ts:787-789`); the
  spring carries the hit. No card.
- **One slice of seven, M1, with no developer card ahead of it.**

## Reads apart

Row 9 of the board, at 1 px/u.

- **The seven against each other**, silhouette before colour: four tall
  arches on the near rim, three flat wedges; then the rider.
- **Against the pet's plain blow**: the renderer's swing arc, round and
  team-coloured, at the pet (`swingFlashFor`, `combat-feedback.ts:575`,
  `cause: "weapon"` at `:580`). A pet attack gets no swing arc today, and
  board M draws its spring at the foe, in tawny.
- **Against the generic burst** it replaces (`impactsFor`,
  `body-impacts.ts:82`, `shape: "burst"` at `:144`): the burst is
  type-coloured and round; the spring is a directed shape on one rim.
- **Against the Warrior's and the Ranger's attack skills**: the steel
  slash or chop with the gold star at the chest, board A's star and
  stuck shaft. Board M has neither star nor shaft.
- **Against board L**: the paw is a print on the ground at the lower
  rim, the lick a tongue of light on the back; the rakes are three red
  gashes on the ground, Feral Lunge's bleed two drops in the air; the
  bones an X past the rim, the knock ring a flat dust ellipse.
- **Against board K's Famine**: two grey jaws at the feet. No jaws, no
  teeth, no claws on board M.
- **Against the minion blows and the Dark bite**: the Vampiric Horror's
  feed is a maroon thread from the wound (`minion-blows.ts`), the Jagged
  Horror's bleed a clot; the Dark bite is a hex mark's
  (`dark-statuses.ts`). None is tawny, none is a spring, and
  `minionBlowOf` reads only `cause: "weapon"` (`minion-blows.ts:113`).
- **Against board B's pin and the lock pane**: B's spark has its shaft;
  M's has none and rides the wedge. The pane is the renderer's either
  way.
- **Against the slam and the knockdown pose**: the slam is an iron band
  with three iron ticks; the knock ring is pale dust, no iron, no ticks.
  The lying pose is the renderer's and sits in the ring.

## What both sides see

The same thing. The landing is neutral and nothing in it is hidden: the
pet's message goes to every client, and the art keys only on its hits.
Row 6's fourth panel is a foe's pet lunging on our caster. The pet's
ears carry its team; nothing of ours does.

## The stack

Row 8's fourth panel. A pounce lands on a foe already knocked down by
another's skill, Bleeding and Crippled: no `knocked` of ours, so the
spring and the dust only, over the renderer's lying pose and cues. A
pet licked while standing on board L's Fertile Season turf: the turf is
the stag's, under it, the lick over its back. A Disrupting Lunge's lock
pane opens beside board B's: both are the lock layer's, one per disabled
skill, never re-timed to the pin. Frequency: one landing per armed blow.
Each pet attack keeps its own recharge, and a second arming only replaces
the first (`#armPetAttack`, `simulation.ts:4368-4410`), so a Ranger with
Predator's Pounce, Enraged Lunge and a 10 s pounce can arm nearly every
blow of one pet. That is still one mark per blow on one foe, so there is
no scrum noise problem.

## Floors

Row 8: the study floor and the Training Ground; the Isle's wet sand and
the Frozen's snow; the Heavenly's marble and the study floor. The tawny
is bright on the dark floors and its dark outline is a second edge; on
pale floors the spring reads on that outline and on its saturation. The
dust is the palest thing on the board and reads by value on dark ground
and by its dark under-ring on pale. The gold rim is thin on cream; the
wedge's breadth carries the elite read there. The pet and the foe stand
on one floor at a melee blow; the mark lies on the foe's layer, its
ground part on that deck.

## Reduced motion

Each landing one held frame: the pounce whole on the near rim with its
dust open; the knock ring open under the lying pose; the drive with its
point in and its ticks, the pin spark beside it; the heavy drive; the
lick risen on the pet's back. Nothing travels, nothing pulses.

## For the renderer

Checked against `origin/main` ff434ae74f on 2026-12-21:
`packages/game-core/src/skills/catalog/ranger.ts`, `catalog/shared.ts`,
`skills/types.ts`, `skills/weapon-attack.ts`, `skills/effects.ts`,
`match/simulation.ts`, `packages/game-session/src/wire.ts`,
`match-host.ts`, `packages/game-protocol/src/p2p.ts`,
`apps/web/src/match-view.ts`, `ui/party-window.ts`, and
`apps/web/src/render/combat-feedback.ts`, `skill-signatures.ts`,
`arena-scene.ts`, `body-impacts.ts`, `elite-moments.ts`,
`minion-blows.ts`, `skill-locks.ts`, `body-conditions.ts`,
`stack-beasts.ts`, `sprite-stack.ts`, `creature-shape.ts`,
`creature-arms.ts`, `steel-arrows.ts`, `signatures/ranger.ts`.

- **The seven are signed nowhere yet**: none in `signatures/ranger.ts`,
  nor in the open Ranger slices.
- **The arming sends nothing.** `#armPetAttack`
  (`simulation.ts:4368-4410`) pays, starts the recharge and sets the
  pet's `armedAttack` for `PET_ATTACK_SECONDS` (10 s, `types.ts:2308`)
  at `:4385`; a second press replaces the first. No cast, no cast bar,
  no `CastFrame`; the owner's cast and swing go on
  (`pet-attacks.test.ts:188`). Its log entry has `events: []`
  (`simulation.ts:4397-4408`), and `wireCombat` leaves an entry with no
  events off the wire (`wire.ts:492-498`). What is sent is
  `creature.armedAttack`, `{ skillId, endsAt }` (`armedAttackSnapshot`,
  `wire.ts:194-204`; `wireIdentity`, `:762`; `WireCreature.armedAttack`,
  `p2p.ts:734`), in every client's snapshot, both teams
  (`match-host.ts:1638-1641`). The client reads it only in the party
  window (`party-window.ts:120`, `:363-369`,
  `docs/art/art-direction.md:176`); `armedAttack` appears nowhere else
  in `apps/web/src` but the training connection, and no arena body
  carries it. **Cut, named.**
- **The landing is the pet's message.** The pet's next melee blow
  carries the skill (`simulation.ts:9739-9744`), resolved by
  `#landArmedAttack` (`:9769-9802`) through `resolveAttackSkill`
  (`weapon-attack.ts:1603`; `resolveAttackSkillOutcome`, `:1617`) with
  the pet as caster, logged as one entry: `cause: "skill"`, `sourceId`
  the pet, `skillId` the pet attack, no `area`, `events` the blow's
  (`simulation.ts:9788-9799`). On the client, a `CombatMessage` whose
  caster is the pet, with **no `skill-used`**: `onCaster` is false and
  no hit is `targeted` (`combat-feedback.ts:437-451`, `:501-503`). A blow
  cancelled as it began spends the arming with no message
  (`simulation.ts:9724-9729`). The Ranger is in neither message.
- **Where it is drawn.** `ImpactFrame.at` (`skill-signatures.ts:367`)
  is the first hit's feet (`strikeFrame`, `arena-scene.ts:5210-5299`),
  the foe, since the blow's `damage` comes first. `caster` is the pet's
  hand, `bodyTall × CASTER_HAND` (0.75, `arena-scene.ts:829`) above its
  feet, and `casterFeet` its feet (`:5269-5273`). The pet stands in
  melee reach at the land (`RANGE_MELEE` 40, `distances.ts:13`; the
  Wolf's `range`, `shared.ts:285`). The art reads `casterFeet.x` against
  `at.x` once, on the first frame, and never again.
- **Which body is which.** The foe is `hits[0]` (`at`). On Predator's
  Pounce the pet is also a hit, the one with `healed` and no `damage`:
  the heal branch makes a hit on any body, the caster too
  (`combat-feedback.ts:385-388`). `ImpactHit` has no id and no
  `creatureLook`: **never key on a body being a pet, never on
  `casterId` against hit positions.** The lick draws only on a hit with
  `healed`, no `damage`, that is not `hits[0]`. The rare case of a foe
  that a turn-heal also healed in the same message (Mark of Protection,
  `turnBeatsOf`, `combat-feedback.ts:629-651`) is the renderer's turn
  beat; the foe is `hits[0]`, so the lick still finds only the pet.
- **The pet's body** is the renderer's: `kind: "pet"`, `look: "beast"`,
  one template, the Wolf (`shared.ts:272-300`; `CreatureKind`,
  `simulation.ts:500-501`), known to the client by `creatureLook` and
  `ownerId` (`match-view.ts:745`, `:760`); a stacked quadruped
  (`sprite-stack.ts:612-614`, `beastSlices`, `stack-beasts.ts:104-116`)
  at drawn radius 10 (`CREATURE_DRAWN_RADIUS`, `creature-shape.ts:73`)
  with two team-coloured ears (`creatureOrnament`,
  `creature-shape.ts:181`), holding nothing (`creature-arms.ts:15-21`),
  with only `stand`, `stride-a` and `stride-b` poses
  (`sprite-stack.ts:539`). No attack pose and no leap: the spring is the
  leap, drawn at the foe. The lick sits over the pet's back, under its
  bar.
- **What plays today, and what the signature changes.** No swing arc on
  a pet attack: `swingFlashFor` draws one for `cause: "weapon"` or
  `type: "attack"` only (`combat-feedback.ts:575`, the check at `:580`).
  The generic impact is the type-coloured `burst` (`impactsFor`,
  `body-impacts.ts:82`; `:105`, `:123`, `:144`), not the attack's gold
  star, which only `type: "attack"` gets and keeps under a signature
  (`combat-feedback.ts:787-789`, #5451). **A signed pet attack replaces
  the burst and keeps nothing under it**: the spring carries the hit
  alone. No elite sigil (`elite-moments.ts:77-98`). Not a minion blow
  (`minion-blows.ts:113`).
- **The hook.** Every beat keys on fields `signatureStrikeOf`
  (`combat-feedback.ts:314`) already builds, through the existing
  `impact` hook (`skill-signatures.ts:646`) keyed on `skillId`: the
  spring on a hit with `damage` that is `hits[0]`; the knock ring on
  `knocked`; the bleed on `applied` including `bleeding`
  (`combat-feedback.ts:403-405`, `:489-496`); the pin on `interrupted`
  (`:408-410`); the lick on the pet's `healed` hit. **No developer
  card.**
- **Misses, blocks, `interrupt-missed`.** No hit, nothing of ours; the
  renderer's guard beats (`attack-missed`, `attack-blocked`,
  `interrupt-missed`, `combat-feedback.ts:707-716`). The attack-skill
  path does not filter `interrupt-missed` (`effects.ts:2782-2816`,
  unlike a spirit's or a weapon's on-hit, `simulation.ts:3492`,
  `weapon-attack.ts:1162`): Disrupting Lunge on a foe using nothing
  carries it, and the drive plays alone.
- **The knockdown.** `knocked` on the hit, no `interrupted` even when it
  stops a spell. The fall is the renderer's pose from
  `knockdownRemaining` (`arena-snapshot.ts:172`); board M draws only its
  landing weight, under the body.
- **The lock pane** (`skill-disabled`, `combat-feedback.ts:696-706`;
  `skill-locks.ts`) is the renderer's, plain, as
  `5273-steel-interrupts-study.md:261-270` leaves it.
- **How the art sits on the renderer's.** The spring and the lick are
  air parts drawn over the foe and the pet; the dust and the knock ring
  are ground parts under the foe, so the lying pose, the death pose, the
  condition cues (`body-conditions.ts`), the floats and the bars stay
  on top. Nothing repaints the pet's figure, the foe's figure, the
  knockdown or death pose, the lock pane, the cues, the guard beats, the
  bars or the floats.
- **Nothing reaches r+8 over a body, nor above the bar line**
  (`OVER_HEAD`, `steel-arrows.ts:80`, `:315`): every point of the spring
  is clamped inside r+8 of the foe's centre and its arch tops out about
  15 u above the foe's centre, under the foe's bar band; the dust
  inside r+8; the knock ring r+6.5 across; the lunge from r+7.5 in; the
  lick to about r+6 over the pet, under its bar.
- **Amounts never drive a look**: no bonus damage, no `healedFor`, no
  count of recharging skills (Enraged Lunge), no bleed or knockdown
  duration, no disable seconds, no `armedAttack.endsAt`.
- **No client timing heuristic.** The landing is never paired with the
  arming (which sends nothing) nor with the owner's recharge starting;
  the lick is never paired with board L's Predatory Season heal; the
  lock pane is never re-timed to the pin; the side is read once and
  never followed.
- **Reduced motion.** Each landing one held frame (above).

### Gaps, named

- **The arming / a readied look on the pet:** needs `armedAttack` carried
  to the arena (a client card) and would show the foe what is armed.
  Cut.
- **A thread from the Ranger to the pet or the foe:** the Ranger is in
  neither message; finding it through `ownerId` is a snapshot read of a
  body up to 350 away. Cut.
- **A spring drawn from the pet:** needs `casterBounds` (#5403,
  `skill-signatures.ts:443`) and follows a body that may walk on. Cut;
  the side read replaces it.
- **The gold star under a pet attack:** would be a one-line client card
  extending #5451's rule to `pet-attack`. Not asked for.
- **An elite sigil for Enraged Lunge:** no `skill-used`. Not asked for;
  the gold rim is the read.
- **Moving, casting a spell, attacking:** the conditions behind
  `knocked` and `applied` are not on the frame. Not a gap: the riders
  key on the result.

### Slice cut

- **M1, all seven:** one `impact` hook per skill id, one family mark
  (the pounce or the lunge), one rider kit (the knock ring, the lick,
  board I's bleed, board B's shaftless pin, the gold rim), keyed as
  above. **No developer card ahead of it**; nothing it draws needs data
  the client lacks.

## Out of scope

Boards A to L and their slices (issues 5464, 5472, 5474, 5488, 5491,
5499, 5500, 5506, 5508, 5516, 5517, 5519, 5532, 5533, 5542, 5557, 5558,
5560, 5567, 5568, 5576, 5582, 5583, 5584, 5606, 5607, 5609, 5624, and
K's and L's slices once filed). The rest of Beast Mastery and pets,
boards N to P (24): N strikes 7 (the other pet attacks above; Scavenger
and Ferocious Strike give the Ranger Energy,
`mechanics-pets-3.test.ts:149`, `:161`, N's to solve), O shouts and
stances 10, P skills 7. Viper's Nest is board I's; the eight rituals
are board L's. Also out: the pet's figure, its poses, ears and any
attack or leap pose, the party window's armed icon, the owner's skill
bar, the swing arc of the pet's plain blow, the generic burst and star
themselves, the knockdown pose, the condition cues, the lock pane, the
guard beats, the floats, the death pose, sound (`cast-motif-attack`,
`audio/combat-sounds.ts:554`), mechanics and game code.
