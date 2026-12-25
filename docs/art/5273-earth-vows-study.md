# Earth Prayers, board D: the vows (#5985)

Board: `5273-earth-vows-study.png`, drawn by
`scripts/assets/5273-earth-vows-study.mjs` with
`scripts/assets/earth-vows-vocab.mjs`, which stacks on `earth-dust-vocab.mjs`,
`earth-status-vocab.mjs`, `steel-scythe-vocab.mjs` and
`steel-stance-vocab.mjs`. Values at rank 12.

## Family language

C's rulings hold (`5273-earth-dust-study.md`, Q352): Earth Prayers are the
Earth family, the Dervish's material is **sand, crusted**, the scythe's pair
(`#d6bf8e` over `#7d6744`) with Earth's dark edge `#1f1c18`, and **the hem**
is the shared mark. D adds no second material and no second band: its nine
are the quiet prayers. Nobody sees them cast, because nothing runs out from
her: no ring, no slap, no landing. A Dervish crusting over with no ring
around her is wearing a vow.

What D adds is **height**. C's seven signs all sit on or under the hem, the
south arc of the body. D's climb: the cap on the crown, the brow, the knuckle
and the buckler off the flanks, the sole under the feet. Nothing past r+6
(Earth's rule), the buckler the widest at r+5. Told apart by where, not by
colour, as everywhere on this body.

## Beside boards

- **Earth's worn marks** (`5273-earth-statuses-study.md`): the rule, the
  dark edge, r+6 and the 600 ms end in pieces, unchanged.
- **Earth's landings** (`5273-earth-strikes-study.md`): the knockdown's
  crack, 26 u, and its dust ring. Shield of Force borrows them whole.
- **Board C** (`5273-earth-dust-study.md`): the hem, the end that strikes,
  `releasedBy`. D's ends give instead of strike, and the signet is a spend.
- **Scythe Mastery A and B** (`5273-steel-scythes-study.md`,
  `5273-steel-releases-study.md`): the swing arcs and B's spend ring. Vow of
  Strength and Sand Shards answer on the arc, not on the foe.
- **The stances** (`5273-steel-stances-study.md`): the flat pale band at
  r+1.25, the streaks, one band however many stances. Pious Concentration
  joins it with a tooth of sand.

## The nine

| skill                   | worn                                                              | what fires                                            | the end                                   |
| ----------------------- | ----------------------------------------------------------------- | ----------------------------------------------------- | ----------------------------------------- |
| Mystic Regeneration     | the cap: three lobes of crust on the crown, 0.85 r                | nothing; the regen is the bar's                       | the cap comes off in three                |
| Fleeting Stability      | the sole: a flat slab under the feet, r+1.4 to r+3.4              | nothing; a stopped knockdown is silent                | run out: crumbles; stopped: splits in two |
| Vital Boon              | the lip: a raised rim along the hem's inner edge, 0.66 r          | nothing                                               | the lip sinks into the hem; heal float    |
| Conviction              | the brow: one lump on the face, 0.55 r, above any condition's cue | nothing; +10 armor shows nothing                      | the brow drops down the face; cure        |
| Vow of Strength (elite) | the knuckle: two lumps off the strong-side rim, r+1 to r+3.5      | every swing: an open arc of grains along the reap     | crumbles                                  |
| Sand Shards             | four slivers standing in from the hem's joints, 0.72 to 0.46 r    | every hit: a shard from the struck foe to each other  | the fourth hit: the shards fly            |
| Shield of Force         | the buckler: a plate off the shield-side rim, r+1.5 to r+5        | the block: a piece to each adjacent attacker          | the catch is the end                      |
| Signet of Pious Light   | nothing                                                           | the spend under B's ring; one piece flies to the ally | none                                      |
| Pious Concentration     | a round sand tooth on the stance band, r+1.25                     | a guarded interrupt: the lost mark's own end          | the band ends as every stance's           |

Rows 1 to 9 of the board, one per skill; row 0 is the seven on one body.

## The prayer board plan

`catalog/dervish.ts` has 85 skills: Scythe Mastery 17 (A and B, done), Earth
Prayers 17 (C 8 and D 9, both done with this board), Mysticism 27, Wind
Prayers 23, no attribute 1 (Enchanted Haste). The count the plan in C's doc
gave for D was eight; Pious Concentration is a stance, not an enchantment,
and makes nine. E (#5986) and H (#5988) are drawn under their own studies.

## Decisions on the open points

1. **Quiet marks, told apart (rows 0, 10, 11).** Seven worn marks, each in
   its own place by height: the cap on the crown (Mystic Regeneration), the
   brow (Conviction), the lip of the hem (Vital Boon), the knuckle off the
   strong-side rim (Vow of Strength), the buckler off the shield-side rim
   (Shield of Force), four shards between the hem's lobes (Sand Shards), the
   sole below (Fleeting Stability). None share a look: all seven can be worn
   at once with one of C's clouds, and they are (row 11). The signet wears
   nothing and the stance is a tooth on the band. Mystic Regeneration shows
   **the mark alone**: no wire field carries the count, so one enchantment
   and four look the same, and the cap is the cue that the regen is running.
2. **The swing's answers (rows 5, 6).** Vow of Strength answers every scythe
   swing, hit, miss or block, with **an open arc of sand grains thrown along
   the reap**, from her feet out to 40 u in 300 ms: steel's arc with Earth's
   grains. The bite on the struck foe is the swing's own; a missed swing has
   no bite and the arc still throws, because the splash still lands. An open
   arc is a swing, a closed ring (C) is a cast. Sand Shards answers only a
   hit, with **a shard flying straight from the struck foe to each other foe
   in reach**, lying across its near rim for 300 ms; straight lines from a
   foe to foes are Sand Shards, straight lines from her are C's end. The
   count is not on the wire: **the mark stays whole**, four shards, until the
   fourth hit's `status-expired`, pushed into that hit's own message
   (`weapon-attack.ts:941-942`), when they come loose and drop with that
   hit's flight. The renderer already reads that end: `endedBySwing` for a
   plain swing, `spentBy` for an attack skill (`OnBodyFrame`,
   `skill-signatures.ts:615`, `:621`). A countdown would need a game-core
   field, `StatusView.hitsLeft`: named, not asked for.
3. **The catches (rows 2, 7).** Shield of Force: the generic guard flare
   stays (#5392) and the shield's own answer is one beat, a piece of the
   buckler flying to each adjacent attacker as the mark comes off, Earth's
   crack and dust ring opening under each as it lands, Weakness's own cue
   on top. The catch ends the shield by `status-expired` in the
   `bearer-blocks` message (`triggers.ts:675-677`), so the renderer sees
   `spentBy = dervish.shield-of-force`; run out, `spentBy` is `null` and
   the buckler crumbles in three. A ranged attack blocked has no adjacent
   attacker: the flare plays, the buckler comes apart in three at her
   side, no piece flies. Fleeting Stability: the stopped knockdown is
   silent, so **the sole breaking in two under her and sinking, 600 ms,
   while she stays standing** is the cue. It is keyed narrowly, because a
   foe's strip and Pious Concentration's loss are `status-removed` too and
   must not claim a stopped knockdown: the stopped knockdown's
   `status-removed` is pushed into the message of the skill that tried it
   (`effects.ts:2849-2854`), so a render-side
   `OnBodyFrame.stoppedKnockdown` is set when her `status-removed` under
   this id arrives in a skill message whose skill has a `knockdown`
   effect (`getSkill`, as `steel-commands.ts:202` reads `spentBy`). Every
   other early end, a strip, the stance's loss or the signet's spend, and
   running out, crumbles in three like every Earth end; the signet's under
   B's ring. A render card, no wire change.
4. **The ends that give (rows 3, 4).** Vital Boon's heal is Earth's
   material, not Holy's light: the lip sinks into the hem and the lumps slide
   onto the lobes, the heal float the renderer's. Conviction's cure: the brow
   drops down the face and is gone, the condition's own cue goes with it.
   Both are impacts on herself under the enchantment's id with no hit on a
   foe: nothing straight leaves her. Beside C's ends, which throw a piece to
   each foe they struck, the difference is the line: a straight line from her
   is a strike, a mark sinking in place is a gift.
5. **The signet and the stance (rows 8, 9).** The signet is a spend by a
   signet: her `status-removed` and `casterRemoved` come in the signet's own
   message, so **B's ring plays** (the spend is the spend, whoever spends)
   and the stripped mark ends under it with no end beat of its own (C's
   `releasedBy`, Decision 4). One piece flies to the ally, settles on its
   near rim and sinks in, 400 ms, the heal float the renderer's. Vital Boon
   stripped this way still pays its 175, a later message under its own id:
   two messages, two beats. With nothing to remove: nothing, the float
   alone. Pious Concentration's tooth is **Earth's material on steel's
   band**: one round dark-edged lump of sand among the Warrior's steel
   points, 0.3 rad apart on a D/W. A guarded interrupt shows the lost
   enchantment's own end beat under the band and nothing else: the
   interrupt is never logged and the lost mark's end is enough, the player
   sees a prayer fall while the cast goes on. With none to lose the band
   ends and the interrupt's own cue plays.
6. **Reads apart and the stack (rows 10, 11).** C's seven stay on or under
   the hem, D's climb the body. Armor of Earth on a Dervish is ochre plates
   on shoulders, chest and nape while the hem is sand at the feet; the cap
   sits on the crown above the nape plate, the brow between. On the band,
   steel points are the Warrior's and the sand lump the Dervish's. The brass
   ring is under all of it. The hem and D's signs never turn with facing
   (C's rule): the knuckle is always east, the buckler always west, only the
   scythe turns. The bar line and the body height at r+8 (#5883, #5652):
   the buckler stops at r+5; only the swing's arc and the shards cross r+8,
   on the ground and in the air between bodies, gone in 300 ms.
7. **Floors and load (rows 12, 13).** On grass the sand is the palest thing
   on the floor and the dark edge carries every lump; in the hall the floor
   is near the shade in tone and the grain over the shade line holds them;
   on wet sand the material is the floor's own colour and the dark edge and
   the shade line are everything; on sandstone the floor is warmer and
   darker and the lumps read pale. The weakest mark on every floor is the
   lip. Load and reduced motion below.

## Reads apart

Row 10. D's seven against C's seven at game zoom: C's are all on or under
the hem and the rim's south, D's climb the body and the rim's flanks. Pious
Concentration beside Frenzy on one band: three steel points, one sand lump.
Armor of Earth over the cap, brow and lip: ochre plates above, sand below,
they share no pixel. An end that strikes (C) and an end that gives (D) are
the same piece on the same line, to a red body or a green one.

## The stack

Row 11. The real Dervish: Mystic Regeneration, Vital Boon, Conviction, Vow of
Strength, Sand Shards and Dust Cloak at once, one hem drawn by the first
worn, five signs in five places, Dust Cloak's grains adrift in the middle.
Everything at once with Armor of Earth: the buckler reaches r+5, the knuckle
r+3.5, the sole r+3.4 (from r+1.4), the cap and the plates stay inside the
rim; the buckler, the knuckle and the sole cross the brass ring at r+3.25
and pass under it. Eight facings: the marks stay, the scythe turns.

## Floors

Row 12: the stack worn, a Vow swing's arc and the sole on grass, the hall,
wet sand and sandstone. The dark edge and the shade line do the work; the
grain is a highlight that may vanish, and does on wet sand.

## Load

Row 13. An 8v8 with two Vow Dervishes swinging every 1.75 s: at most two
arcs alive at once, 45 grains and one open line each, gone in 300 ms, and a
shard flight per Sand Shards hit. Nothing of D persists on the ground. Per
worn mark three to nine small polygons, drawn once and cached as every
`onBody` still; the dearest is the buckler, nine points and three studs.

## Reduced motion

Row 13, panels 3 and 4. Marks laid whole at once, no forming. The arc stands
at its reach, 40 u, for 300 ms with no run; the shards are already landed; no
fade on ground art, the crack and the dust ring hold, then go
(`rm-ground-art`). The ends as stills: one frame of the lip half sunk, of
the sole broken, of the cap's pieces on the ground, for the end's 600 ms.
The guard flare and the floats are the renderer's and keep their own rules.

## For the renderer

Confirmed at `c0fd6ebf5b`:

- **Eight worn marks are `onBody` with an `end`** (`OnBodyFrame`,
  `skill-signatures.ts:539`; `OnBodyArt`, `:645`; `OnBodyEnd`, `:666`): the
  seven enchantments and the stance's tooth, keyed on `worn`, `startedAt`,
  `endsAt`, `moving` (the sole's streaks), `facing` (ignored: the marks are
  the screen's). The signet has no worn mark.
- **Every firing is a message under the status's id with her as source**,
  through `#logFired` (`match/simulation.ts`): Vital Boon's and Conviction's
  `ends` (`statuses/dervish.ts:637`, `:886`), Vow of Strength's
  `bearer-attacks` (`:106`, `:125`), Sand Shards' `onAttackHit` (`:157`)
  and `endsAfterHits` (`:159`), Shield of Force's `bearer-blocks` (`:1052`,
  `:1073`). Each is an `impact` hook (`ImpactFrame`, `:370`; `ImpactHit`,
  `:300`).
- **Vow of Strength and Sand Shards draw from her feet and the struck foe.**
  Vow's message holds the adjacent foes as hits and no `skill-used`, so no
  hit is targeted; `casterFeet` is the arc's origin and its direction is
  `ImpactFrame.shoutedFrom.facing` (`skill-signatures.ts:422`), her facing
  pinned on the strike's first frame for every strike with a seen caster
  (`arena-scene.ts:5533`), the same way the scythe's own swing art faces.
  Sand Shards' message holds the other adjacent foes; the struck
  foe is not in it, and the flight takes it from the scythe hit of the same
  tick (named under Gaps).
- **The ends that give**: Vital Boon's heal is an impact on her with
  `healed` and `healedFor`; Conviction's cure carries `removalHits` and its hits' `removedIds`,
  no damage. Both play the mark's sinking; the float is the renderer's.
- **Shield of Force's catch**: `attack-blocked` on her draws the guard flare
  (`combat-feedback.ts:444`); the `bearer-blocks` message holds the
  attackers as hits with `knocked` and `applied` Weakness, and her
  `status-expired` comes in the same message (`triggers.ts:675-677`), so
  `OnBodyFrame.spentBy` is `dervish.shield-of-force` (`SpentEnds`,
  `guard-beats.ts:183`) and `null` when it ran out. The art plays the
  piece, the crack and the dust from that one frame; with no hit, the
  buckler comes apart at her side.
- **Sand Shards' fourth hit ends it by `status-expired`** in the weapon
  hit's own message (`weapon-attack.ts:941-942`): `endedBySwing` for a
  plain swing, `spentBy` for an attack skill. Not `status-removed`.
- **Fleeting Stability's stopped knockdown is silent** (`preventsKnockdown`,
  `skills/effects.ts:1197`, `:2849`): only her `status-removed` follows,
  in the message of the skill that tried the knockdown. `stoppedKnockdown`
  is a render-side field on `OnBodyFrame`: her `status-removed` under this
  id in a skill message whose skill has a `knockdown` effect. A foe's
  strip and Pious Concentration's loss are `status-removed` in a message
  whose skill does not knock down, and crumble like running out; no wire
  change.
- **The signet is a spend under B's ring**: her `status-removed` and
  `casterRemoved` in the signet's message, the ally's hit with `healed`.
  `releasedBy` (C's Decision 4) ends the stripped mark; nothing new.
- **Pious Concentration's guarded interrupt** (`interruptGuarded`,
  `skills/effects.ts:1292`, `lose-enchantment` at `:1310`): the lost
  enchantment's `status-removed` is the only message; with none to lose the
  stance ends and the interrupt lands. Nothing to hook beyond the ends.

Slices, lane `area:render-5`, after C's slices: **D1** the seven worn marks,
the stance's tooth and their ends, `stoppedKnockdown`, the ends that give; **D2**
the swing's answers, the shield's catch and the signet's spend and gift.

### Gaps, named

- **`stoppedKnockdown`** is the one new frame field, render-side only
  (above); `spentBy` and `endedBySwing` already cover the shield's catch
  and the shards' fourth hit.
- **Sand Shards' struck foe** is not in its message. D2 takes it from the
  scythe's weapon hit logged in the same tick, or, if that pairing is not
  clean, draws the shards from her feet; the study prefers the foe.
- **Sand Shards' count** has no wire field; `StatusView.hitsLeft` would
  carry it. Named, not asked for: the mark stays whole.
- **A guarded interrupt** has no event of its own; the lost mark's end is
  the cue. A wire event would be a game-core card, not asked for.

## Out of scope

Any `.ts` under `apps/web/src/render`; catalogue, status or wire changes;
C's seven clouds and Mystic Sandstorm; Mysticism (E, F, G) and Wind Prayers
(H, I) beyond the plan's counts; Scythe Mastery's A and B; the status icons;
the brass ring and the stance band themselves. Player docs: none, an art
study.
