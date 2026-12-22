# Steel scythes study: Scythe Mastery board A, the reap

Study for #5273's Dervish slice, board A: the nine Scythe Mastery attacks
that lose no Dervish enchantment. It is the first Dervish board, so it sets
the Dervish's family language inside the Steel family (the scythe, the
reap, the cleave) and the Scythe Mastery board plan for board B. It is a
study: a doc, a board and the script that regenerates both; nothing here is
in the game yet (`apps/web/src/render/signatures/dervish.ts:5` is the empty
`DERVISH_SIGNATURES: SignatureTable = {}`, so `signatureStrikeOf` returns
nothing for any Dervish skill today).

- Board: `5273-steel-scythes-study.png` (1076 x 5906, 1994 KB), drawn by
  `scripts/assets/5273-steel-scythes-study.mjs` at 2 px/unit (bodies
  28 px), with close-ups at 2.6x and game-zoom panels at 1 px/unit.
- Kit: `scripts/assets/steel-scythe-vocab.mjs`, stacked on the whole Steel
  kit through `steel-dagger-vocab.mjs` (Warrior A's edge, bite, stamp,
  parry and glint; E's crit, chop, carry and fan; Assassin A's thrust,
  opening, spokes and band test, and the renderer's skill arc). It adds
  only the scythe, the reap, the bite per body, the round, the draw-in and
  the sand, and changes nothing it borrows.
- Skills: `packages/game-core/src/skills/catalog/dervish.ts`, line numbers
  from `origin/main` `2a7ac5345f`, verified at `0433a167ac`.

The epic's Steel line is "white steel, motion blur, … dervish sand". Board A
takes the three literally: the steel is A's; the blur is the crescent's
ghosts; the sand is the one accent, a thin line of matte grains off the
crescent's trailing edge and nothing else.

## Family language

A scythe does not hit one foe; it hits whoever stands in its crescent. The
wielded scythe has `cleaveTargets: 2` (`equipment/weapons.ts:303`): every
blow and every attack skill strikes the target and up to two more foes
within `AREA_ADJACENT` (40 u) of the target, nearest first, on the target's
floor (`cleaveVictims`, `skills/weapon-attack.ts:221-240`). Each victim
rolls its own miss, block, crit and damage, and the skill's effects run
once per victim hit (`:1670-1794`, #977). The family's job is that **one
sweep reads as one crescent that lands on several bodies**, at game zoom
and from real events, and that a plain scythe swing reads as neither. Each
attack has four beats: the wind-up is the renderer's pose; the reap is
ours; the land is a bite on each body struck; the payoff is one of the
earlier boards' marks, the round, the draw-in, or nothing.

- **The reap** (every land). One translucent steel crescent, polar about
  the Dervish's feet (`casterFeet`), from the scythe hand (r+1, 1.55 rad
  right of the line to the primary: back-right, where the pose winds up)
  round the front through each struck body and 0.35 rad past the last, at
  least the pose's 110° (`weapon-pose.ts:148`). It runs **low, at the
  feet**: through each body's foot point, 0.7 r under its centre. Its
  radius runs from the hand to the first body and then from body to body,
  so it passes through exactly the bodies struck, wherever they stand. A
  lune, 11 u at its thickest and thin at both ends, `STEEL.steel` at 0.42
  with a 0.7 u iron outline and a 1.1 u lit edge `#eef3f9` outside; three
  ghosts of the outer edge trail it in `STEEL.motion`, 0.12, 0.24 and
  0.36 rad back, fading with the strike; the blade itself, a 9 u hooked
  steel curve, at its leading tip.
- **The bite** (per body struck). A short curved slit, 6 u, cut in from
  the rim on the side the crescent came from, turned down toward the feet
  where the reap runs: iron, a dark core, A's lit edge along its lip, by
  the renderer's gold star. It is not A's chevron (a blow from the
  shoulder), not E's wedge (an axe that stays) and not Assassin A's notch
  (a point that went in): it lies along the travel.
- **The round** (Chilling Victory, Reap Impurities, Crippling Victory).
  Three short blades of dark iron with a lit outer edge laid in a broken
  ring at a body's feet, a ground ellipse at 0.45, r+12 wide, 1.35 rad
  each, 120° apart, each hooked outward at its tip: the blow handed on to
  the ground round the body. Ground art, under the bodies. It never points
  at a neighbour, because the frame never says which neighbour a splash
  came from.
- **The draw-in** (Victorious Sweep). Three short streams of sand grains
  curling in to the Dervish's chest from the front, thinning as they
  arrive, over a faint matte sand wash: the gain pulled out of the reap.
  Not Holy's rays, not light from above.
- **The sand** (the accent). Grains of `#d6bf8e` over a `#7d6744` shade,
  0.55 to 0.9 u, every other sample along the inside of the crescent's
  tail, from the hand to just past its thickest point, a little behind
  the sweep: shed off the trailing edge.
- **No elite hairline.** Board A has no elite.

**The crescent is the read.** At game zoom the per-skill read is at body
scale: a pale crescent wider than the body, bending round the Dervish's
front, and a dark slit on each foe it met. The sand is 1 px grains and is
the second read. Nothing per skill is smaller than that: the bar names the
skill.

**The sand holds three lines.** Not Earth's: no ochre dust puffs, chunks,
cracks, rims or tremor (`5273-earth-strikes-study.md`), the obvious risk;
the grains lie in one line, in the air, tied to the blade, and never
settle into a disc. Not Paragon or Holy gold: matte, unlit, no glow and
nothing from above. One accent in one place: off the crescent's trailing
edge, and in the draw-in, which is the same sand pulled back.

**No stamp.** The crescent's width carries the scythe's weight. A's stamp
at the feet is not used on any scythe attack.

## Beside the Steel boards

- **Warrior A** (`5273-steel-blows-study.md`): the edge fan is filled from
  the shoulder to a lit arc over one foe; the reap is wider and lower, a
  lune not filled to the body, curved round the Dervish's front, through
  several. A's bite is a chevron; ours is a slit along the travel. A's
  parry and glint are borrowed unchanged.
- **Warrior E** (`5273-steel-sweeps-study.md`): Cleave (`CLEAVE`,
  `steel-sweeps.ts:814-815`) is the closest prior art: the chop and wedge
  on the target, then a carry from the target to each splashed foe. A
  chop plus carries, starting at the target; the reap is one crescent
  starting at the hand and passing through the target, with no wedge
  (row 10). E's crit mark is borrowed unchanged. E's fan (Triple
  Chop) widens a chop from the shoulder across the foes and the whirl
  (Cyclone Axe) turns round the Warrior at chest height; the reap comes
  from the hand round the front, at the feet.
- **Warrior F, M**: F's `overBand` is the band every look here is tested
  against; M's rule holds: `damage` 0 is not `struck`, and a hit with no
  damage of its own gets no bite.
- **Ranger A** (`5273-steel-arrows-study.md`): the model for one accent in
  one place. The fletch is on the vanes and nowhere else; the sand is off
  the crescent's tail and nowhere else.
- **Assassin A** (`5273-steel-daggers-study.md`): the thrust is short,
  straight and points in; the reap is long and curved. Jungle Strike's
  spokes are flat charcoal running between bodies; the round is lit iron
  staying at one body's feet (row 11).
- **Water, Earth and Holy**: the round's three risks, row 11.

## The nine

Values at rank 12 (`atTwelve`). "Fields" are what the look keys on; a
field the frame lacks is in § For the renderer, named and cut. Attack class
`melee` on two of them changes nothing: cleave is the wielded weapon's
(`weapon-attack.ts:228`, `:1669`); the class is only a wield requirement
(`activation.ts:381`).

| Skill (catalog)                  | Cost, time      | Fields                                                                               | Look                                                           |
| -------------------------------- | --------------- | ------------------------------------------------------------------------------------ | -------------------------------------------------------------- |
| Victorious Sweep (`:568-624`)    | 5e, 0 s, 4 s    | struck hits; a hit on the caster with `healed` > 0 when a foe hit had less Health    | reap, bites; the draw-in on the caster's `healed`              |
| Zealous Sweep (`:626-670`)       | 5e, 0 s, 10 s   | struck hits, one per foe; the frame's `energy`                                       | reap, bites; A's glint at the hand                             |
| Chilling Victory (`:1427-1472`)  | 6 adr           | struck hits; `damage` 2 or more on every body the cold reached beside a blow         | reap, bites; the round at each hit counting 2 or more          |
| Crippling Sweep (`:1608-1648`)   | 5e, 0 s, 6 s    | struck hits; `applied` holds `crippled`                                              | reap, bites; the renderer's Crippled cue; the moving bonus cut |
| Reap Impurities (`:1879-1936`)   | 5 adr           | struck hits; `removed` ≥ 1 on each foe hit that lost a condition                     | reap, bites; the round at each hit with `removed`              |
| Crippling Victory (`:1985-2042`) | 6 adr           | blow hits hold `crippled`; a hit without it is a splash; `damage` 2+ with it is both | reap and bites on `crippled` hits; the round on the splashed   |
| Lyssa's Assault (`:2044-2085`)   | 5e, 1/2 s, 15 s | struck hits; `interrupted`; the disable is a `skill-disabled` for the lock layer     | reap, bites; A's parry on each `interrupted` hit               |
| Radiant Scythe (`:3000-3053`)    | 6 adr           | struck hits; the frame's `energy`                                                    | reap, bites; A's glint; the Energy bonus cut                   |
| Farmer's Scythe (`:3055-3089`)   | 5e, 0 s, 20 s   | struck hits (two or more is the fact)                                                | reap, bites; the recharge is the bar's                         |

Rows 1 to 9 are the nine, each with the land, the payoff or the other
case, the case left and a game-zoom or close-up panel. Stack scenes live
in skill rows: one foe and three (rows 0 and 2), a row and a cluster
(row 2), a splash-only foe (row 3), a foe with and without a condition
(row 5), the target spared (row 6), a caster and an idle foe (row 7).

## Decisions on the open points

1. **Cleave and splash: as recommended, with what the code proves.** No
   general field tells them apart. A splash pushes the same `damage`
   event as a blow, with no type, area, source or cleave flag
   (`effects.ts:500-506`, `:2172-2180`); `signatureStrikeOf` counts every
   `damage` event on a body into `damage` (`combat-feedback.ts:390`) and
   sets `targeted` only on the body named by `skill-used.targetId`
   (`:468-474`). A foe that was only splashed is a hit with `damage` 1,
   `critical` false and `targeted` false: the same as a plain cleaved
   foe. So the crescent passes through every hit, and the round is drawn
   only for the three splash skills, from the counts. Two skills give
   more, and the look takes it: **Crippling Victory**'s blow always
   cripples and the splash never does, so a hit without `crippled` in
   `applied` is a splash and the crescent skips it (row 6); **Reap
   Impurities**' splash source is exact, a hit with `removed` ≥ 1 (row 5).
   The issue's premise that Chilling Victory's qualifying foe is the one
   that counts 2 does not hold: every foe next to a qualifier counts 2 as
   well, and a body can reach 4 (row 3). The round there marks "the cold
   reached this body", not "this one qualified". No position heuristic.
2. **Damage-type tint: none.** Cold, holy and earth are on no
   `ImpactHit` field and on no event. The round stays Steel; row 11 holds
   it beside Water's ring, Earth's dust and Holy's flash ring.
3. **The sand accent: as recommended, drawn.** A thin matte stipple off
   the crescent's trailing edge, `#d6bf8e` over a `#7d6744` shade, the
   figure's `#e0a040` greyed down; shown on all four floors (row 13).
   Proposed hex: the one pair.
4. **Weight: no stamp.** The crescent's width is the weight.
5. **Cuts: as recommended.** Crippling Sweep's moving bonus, Radiant
   Scythe's Energy bonus and Farmer's Scythe's instant recharge, each with
   no tell. Lyssa's 1/2 s wind-up gets no cast art (`cast-beats.ts:65`).
6. **The prayer lines' family: not this study's.** Earth Prayers (17),
   Mysticism (27) and Wind Prayers (23) are enchantments and prayers; the
   architect decides with the asset-designer before any Dervish board C is
   cut.
7. **Two additions.** The reap runs low, through the feet, because the
   issue asks for it lower than A's edge and because at chest height it
   crosses more bar bands (§ Floors). And the sweep may be **mirrored**:
   when the sweep from the off side (back-left) keeps more of the crescent
   clear of every band, it is drawn from there, as Assassin A turns its
   landing the shorter way. For those facings the pose's 110° back-right
   reap and our crescent disagree for the 0.45 s swing; the eye takes the
   crescent, which is between the bodies. The pose's side is not on the
   frame.
8. **Victorious Sweep's draw-in: once per message.** The gain fires once
   per foe hit that had less Health (the `if` runs per victim), so
   `healed` on the caster can count up to 3. A count of heals is not drawn
   as three draw-ins; the bites already say how many were met.

## Reads apart

- **The reap, a plain swing** (row 0): one crescent through the struck
  with a slit on each; the pose and the renderer's swing flash, a 2 u arc
  at r+6 for 0.12 s.
- **The reap, E's Cleave, A's edge** (row 10): one crescent from the hand
  through all three; a chop with a wedge then a carry to each; a fan from
  the shoulder with a chevron and a stamp.
- **The reap, Assassin A's thrust** (row 10, panel 4): long and curved
  round the attacker; short, straight, with its dark shadow.
- **The round, Jungle's spokes** (row 11): lit iron blades at one body's
  feet; flat charcoal between bodies.
- **The round, Water, Earth, Holy** (row 11): three iron blades; a teal
  ring with droplets; ochre dust puffs; a white-gold flash ring.
- **The sand, Earth's dust** (row 11, panel 4): a single line of grains
  in the air along steel; soft puffs on the ground with an ochre core.
- **Zealous, Radiant** (rows 2 and 8): the same glint; the bar tells them
  apart.

## The stack

Row 12, and the scenes folded into skill rows:

- **A reap on one foe and on three** (rows 0, 2): one crescent either way,
  a bite on each.
- **A row and a cluster** (row 2): the row on an arc round the Dervish
  reads whole; in the cluster one struck foe stands over another's r+8
  line in its column, and the crescent is cut there.
- **Zealous on one and three** (row 2): one bite or three, one glint.
- **Chilling Victory, one foe qualifying and one not** (row 3): every body
  next to the qualifier counts 2 and gets a round; a foe only splashed
  counts 1 and draws as cleaved.
- **Reap Impurities with and without a condition** (row 5).
- **Crippling Victory, the target spared** (row 6).
- **Lyssa's on a caster and on an idle foe** (row 7).
- **A blocked target with a struck cleaved foe** (row 12): a blocked blow
  makes no hit (`blocked` is only added to a body that already has one,
  `combat-feedback.ts:503-510`), so the frame holds the cleaved foe alone:
  the crescent through it and its bite; the target gets the renderer's
  float. Bite only where struck.
- **A critical reap** (row 12): E's crit mark at the bite, per hit; each
  cleaved foe rolls its own crit (`weapon-attack.ts:1752-1765`).
- **Two Dervishes on one foe** (row 12): two messages, two complete looks,
  per message and per hit, never per foe.
- **A dead target**: no hit, no look. **A foe on another floor**: not
  cleaved (`cleaveVictims` reads `floors`) and not on the frame.
- **A foe due north, every r+8 dashed** (row 12): § Floors.

## Floors

Row 13: the reap on one foe, on two with a round, and the draw-in on the
four floors the issue names. On the hall `#3a3834` and the Training Ground
grass `#353926` the pale crescent and its lit edge read at once and the
grains are the lightest warm thing on the floor; the round's iron is
within a step of the floor and its lit edge carries it. On heavenly ground
`#e8dfc8`, the palest, the crescent's fill vanishes and its iron outline
and ghosts carry it; the grains read by their shade dot. On Sandstone
Steps (the desert's ground `#5e5441`, `arena-palette.ts`), sand on sand,
the grains are two steps lighter than the floor with a shade under each,
and read as grains because they lie in a line along steel.

**The bar band.** Nothing of ours lies over any body's r+8 line within its
column, measured as #5652's `overBand` (`steel-vocab.ts:252`): the line at
r+8, the column r+8 either side, open upward, for the Dervish and every
hit. A 110° crescent passes close to the Dervish's own column: this
board's risk. Three rules carry it, in order:

1. the sweep runs from the scythe hand, unless the mirrored sweep keeps
   more of the crescent clear (by more than 2% of its samples);
2. what still enters a band is cut: the crescent is drawn in its clear
   runs, its ghosts and grains only where clear, its blade only when wholly
   clear;
3. each bite starts at the rim the crescent came from, turned toward the
   feet, and slides down the rim in 0.15 rad steps, at most 2.2 rad,
   until it and its slit are clear; otherwise it is left out.

The script measures the reap on one foe over 360 facings of the pair at
39 u:

| Facings at 39 u           | Share |
| ------------------------- | ----- |
| sweep mirrored            | 49.7% |
| crescent whole            | 62.2% |
| crescent trimmed at a tip | 14.2% |
| crescent cut through      | 23.6% |
| crescent gone             | 0.0%  |
| bite left out             | 16.4% |
| nothing of ours           | 0.0%  |

The 16.4% is the foe within 29.5° of due north: it stands over the
Dervish's own line inside her column, and no point of its rim is clear, so
the bite is the renderer's star and float alone (row 12, panel 4, left).
The crescent's middle is cut there too, and its two ends, out of the
column, stay. The slide clears none of the single-foe facings; it acts
when another body's band covers the meeting point. "Trimmed" is the
crescent's tail end entering the foe's own band. Groups add a second case
the single pair does not: a struck foe standing over another struck foe's
r+8 line in its column (a cluster, a file of foes) cuts the crescent
between them (row 2, panel 3); the bites still carry the read.

## Reduced motion

Row 14: one frame held 300 ms, no travel of ours, no shake. The crescent
is a still at its full sweep with its ghosts as still lines; the bites,
the round and the draw-in are drawn at once at full size. The 300 ms fade
in and out is the only motion, as the existing looks do. The renderer's
floats and lock pane keep their own rule.

## For the renderer

Hooks per skill id, from what `signatureStrikeOf`
(`combat-feedback.ts:337`) already builds. No wire field, no game-core
change. Every art that draws at the hand sets `casterBounds`
(`skill-signatures.ts:443`, #5403); every art that reaches cleaved or
splashed hits past `bounds` sets `hitBounds` (`:464`, #5486).

- **What reaches the frame, confirmed.** Each cleaved foe is its own
  `ImpactHit` (`skill-signatures.ts:295-363`), `targeted` false; the
  primary is `targeted`. `damage` counts the `damage` and `life-stolen`
  events on the body (`combat-feedback.ts:390`); `critical` is any of
  them critical (`:392`); `interrupted` on `interrupted` or
  `attack-interrupted` (`:433`); `applied` and `removed` only on a body
  that already has a hit (`:477-485`, `:517`); `healed` on a `heal` event,
  the caster included, with `targeted` false (`:410`); the frame's
  `energy` on an `energy-gain` to the caster (`:437`,
  `skill-signatures.ts:376`).
- **The crescent's centre**: `casterFeet` (`skill-signatures.ts:373`),
  render-only; `ImpactFrame.caster` is one hand point and the scythe hand
  is geometry from `casterFeet` toward the primary. Each hit's foot point
  is `at` plus 0.7 r down; the bodies are foes at `ACTOR_RADIUS`.
- **The hits the crescent passes through**: every hit with `damage` > 0,
  the primary first (`targeted`), or the first hit when the primary made
  none; for `dervish.crippling-victory`, only the hits holding `crippled`.
- **The band**: the mirror, the cut and the bite's slide as § Floors,
  against every body on the frame (`hits` and `casterFeet`).
- **`dervish.farmers-scythe`**, **`dervish.crippling-sweep`**: `impact`:
  the reap through the hits and a bite on each struck hit, 400 ms from
  `ImpactFrame.age` then B's 300 ms fade; on `critical`, E's crit mark at
  that bite. Crippled is the renderer's cue. A blocked blow is no hit.
- **`dervish.zealous-sweep`**, **`dervish.radiant-scythe`**: as above, and
  A's glint at `caster` when the frame's `energy` is set. One glint.
- **`dervish.victorious-sweep`**: as above, and the draw-in into
  `casterFeet` when a hit on the caster has `healed` > 0. Once.
- **`dervish.lyssas-assault`**: as above, and A's parry at each hit that
  is `interrupted`. No `cast` hook. The disable is the lock layer's
  (`skill-locks.ts:191-195`).
- **`dervish.chilling-victory`**: as above, and the round under each hit
  with `damage` ≥ 2. Ground art.
- **`dervish.reap-impurities`**: as above, and the round under each hit
  with `removed` ≥ 1.
- **`dervish.crippling-victory`**: the reap and bites on the hits holding
  `crippled`; the round under each hit without `crippled`, and under each
  with `crippled` and `damage` ≥ 2.
- **Timing**: the reap and its bites 400 ms, then the fade to 0.7 s; the
  ghosts fade over the 400 ms; the round and the draw-in with the land.
- **Nothing reaches r+8**: the crescent runs at the feet and is cut at
  any band; the bite is on the rim, slid or left out; the round is ground
  art at the feet; the draw-in's grains are tested one by one.

### Gaps, named

Each needs data the client lacks. None is added; each is cut or is a
developer's card.

- **Cleave or splash**: no field (Decision 1). A splash-only hit counting
  1 draws as cleaved: crescent and bite, no round. A cleave-or-splash flag
  on `ImpactHit` would be a game-core and wire change: not this study's.
- **Which foe qualified** (Chilling Victory's and Crippling Victory's
  "less Health", Victorious Sweep's): only through the counts and the
  caster's `healed`. Never from the snapshot.
- **The damage type** (cold, holy, earth): on no event. Cut.
- **"Moving"** (Crippling Sweep): the server's test. Cut.
- **"Enchanted"** (Lyssa's): only through the lock layer's
  `skill-disabled`. Never from the snapshot.
- **The recharge** (Farmer's Scythe): on no impact field; the bar shows
  it. The client never counts hits to fire a look of its own.
- **Amounts**: +21, 70, +17, 3 Energy, +13, 26, 34, 50%, +25, 5.8, +29,
  10 s, 7 s, 8 s: none drives anything.
- **The pose's side**: not on the frame. When the sweep is mirrored, the
  pose and the crescent disagree for the swing (Decision 7).

### Slice cut

- **A, the reap** (rows 1 to 9): all nine in one slice, under the epic's
  ~12: Victorious Sweep, Zealous Sweep, Chilling Victory, Crippling Sweep,
  Reap Impurities, Crippling Victory, Lyssa's Assault, Radiant Scythe,
  Farmer's Scythe. One `impact` per skill id in a new `steel-scythes.ts`:
  the reap, the bite, the round, the draw-in, the sand and the band rules,
  with the borrowed parry, glint and crit. Everything it keys on
  (`damage`, `targeted`, `critical`, `interrupted`, `applied`, `removed`,
  `healed`, `energy`, `caster`, `casterFeet`) is on `ImpactFrame` today.
  It does not split: the three splash skills need only the round on top
  of the shared reap, and splitting them off would ship six looks that
  are the reap alone.
- **Lane**: the epic's Order puts Dervish in `area:render-3`
  (Necromancer, then Ranger, Assassin and Dervish), serial after the
  Assassin slices.

## The Scythe Mastery board plan

Confirmed as the issue proposed. `catalog/dervish.ts` has 85 skills:
Scythe Mastery 17, Earth Prayers 17, Mysticism 27, Wind Prayers 23, no
attribute 1. All 17 Scythe Mastery skills are attacks. The rule, by
`attributeId`, `type` and effect kinds: a Scythe Mastery attack is on
**board B** when it, on a hit or a miss, removes a Dervish enchantment from
the caster (a `remove-status` with `profession: "dervish"`,
`from: "caster"`, directly or through `LOSE_DERVISH_ENCHANTMENT` `:41`,
`PIOUS_ASSAULT` `:91` or `WEARYING_STRIKE_EITHER_WAY` `:130`), and on
**board A** otherwise. 17 = 9 + 8.

- **A, the reap (9)**: this board.
- **B, the release (8)**: Wounding Strike `:291` (elite), Eremite's
  Attack `:718`, Reaper's Sweep `:1355` (elite), Pious Assault `:1399`,
  Wearying Strike `:1474`, Irresistible Sweep `:1566`, Rending Sweep
  `:1650`, Twin Moon Sweep `:3156`.

What B takes from A: the reap and the bite for every one of them; the
round for Pious Assault's splash; the crescent drawn through every hit,
which carries Eremite's Attack's cleave-all (`cleavesAllWhen`, `:747`)
with no new shape. B adds the enchantment's release, and the elite
hairline for its two elites.

## Out of scope

- Board B and its slice; the three prayer lines and their family.
- The renderer's own pieces: the Dervish figure and its sash (#4919,
  #5034, `DERVISH_TONES` cloth `#7a4a2a`, accent `#e0a040`, steel
  `#c4ccd6`), the weapon pose, the orange skill arc, the swing flash, the
  gold star, the crit tint, the floats, the lock layer and the condition
  cues.
- Any game-core or wire change: a cleave-or-splash flag, a damage type on
  `ImpactHit`, a "moving" or "less Health" flag.
- Sound, mechanics and game code.
