# No attribute, the brawl: signature study (Warrior slice, board M)

Part of #5273. Board M is the last Warrior board: the twelve Warrior
skills with no attribute. It is chained on every board before it: L (the
shouts, [`5273-steel-shouts-study.md`](5273-steel-shouts-study.md)), K
(the stances and the blows,
[`5273-steel-footing-study.md`](5273-steel-footing-study.md)), J (the
blocks, [`5273-steel-blocks-study.md`](5273-steel-blocks-study.md)), I
(the sword slashes,
[`5273-steel-slashes-study.md`](5273-steel-slashes-study.md)), H (the
sword bleeds, [`5273-steel-swords-study.md`](5273-steel-swords-study.md)),
G (the smashes on the fallen,
[`5273-steel-smashes-study.md`](5273-steel-smashes-study.md)), F (the
knockdowns, [`5273-steel-hammers-study.md`](5273-steel-hammers-study.md)),
E (the crits and sweeps,
[`5273-steel-sweeps-study.md`](5273-steel-sweeps-study.md)), D (the
wound chain, [`5273-steel-bleeds-study.md`](5273-steel-bleeds-study.md))
and the Strength boards A (the blows,
[`5273-steel-blows-study.md`](5273-steel-blows-study.md)), B (the
stances, [`5273-steel-stances-study.md`](5273-steel-stances-study.md))
and C (the signets, shouts and skills,
[`5273-steel-signets-study.md`](5273-steel-signets-study.md)), and keeps
their format. The board is
[`5273-steel-brawl-study.png`](5273-steel-brawl-study.png), drawn by
`scripts/assets/5273-steel-brawl-study.mjs` from
`scripts/assets/steel-brawl-vocab.mjs`, which builds on L's
`steel-shout-vocab.mjs` (and through it on K's, J's, H's, G's, F's, E's,
D's, B's and A's vocabularies), on C's `steel-signet-vocab.mjs` for the
rim's arc and on B's `steel-stance-vocab.mjs` for the nicks. Ranger B's
`steel-interrupt-vocab.mjs` is drawn only for the pin, the daze stars and
the lock layer's pane. This doc holds the reasoning and the renderer
notes.

**The board.** On `origin/main` (ff434ae74f),
`packages/game-core/src/skills/catalog/warrior.ts` has 140 skills, and
exactly 12 have a top-level `attributeId: undefined`, most with the
comment `// GW1's "No Attribute"` (`:163-164`). A 13th
`attributeId: undefined` at `:5844` is the `count` filter inside
Flourish's `per`, not a skill's. **Board M is those twelve.** With M the
plan of #5493 closes: 38 Strength (A 11, B 15, C 12) + 19 Axe (D 9, E 10) + 22 Hammer (F 11, G 11) + 19 Swordsmanship (H 8, I 11) + 30 Tactics
(J 12, K 10, L 8) + 12 = 140. By kind: three interrupting attacks
(Distracting Blow, Skull Crack, Distracting Strike), two other attacks
(Wild Blow, Symbolic Strike), one touch skill (Grapple), two stances
(Frenzied Defense, Flurry) and four shouts ("For Great Justice!",
"Coward!", "You're All Alone!", "On Your Knees!"). None has a signature:
none appears in `apps/web/src/render/signatures/warrior.ts` (165 lines;
C2's shouts at `:116-119`, Frenzy at `:91`, Dwarven Battle Stance at
`:95-98`, the G1 standing blows at `:158-164`). The only render files
that name them are `status-icons.ts:92`, `:111`, `:112` (the three
statuses' icons) and `skill-locks.test.ts:122` (Distracting Blow's lock).

The family's job here: **the brawl.** These are the tricks any Warrior
knows without training, and most of them pay for what they take: a swing
that does no damage, just to stop a hand; a blow that always crits but
throws away every strike of adrenaline; a hold that puts both bodies on
the ground; a stance that blocks three blows in four but doubles every
hit that lands; a stance that swings faster but lighter; a dare shouted
at one foe. No attribute means no line of its own, so M adds no beat
where A to L already have one:

- the blows are A's edge, bite and stamp at the skill id's weight;
  Skull Crack's bite sits at head height, as Headbutt's (`at: "head"`,
  `steel-blows.ts:661-665`);
- the interrupts are A's **parry** (`interrupted`,
  `5273-steel-blows-study.md:74`; `steel-blows.ts:295-315`);
- crits are E's **crit mark** (`steel-sweeps.ts:108-118`), and a blow
  that takes a stance is E's **breaker** (`steel-sweeps.ts:240-253`);
- the falls are A's **fall** with K's clamp, the Warrior's own K's
  **self-fall** (`5273-steel-footing-study.md:131-137`), and the hold's
  reach K's **push** (`:138-`);
- the stances sit in B's band: Flurry is B's **teeth**
  (`5273-steel-stances-study.md:55-59`); Frenzied Defense's block is J's
  **guard** and **flare** (`5273-steel-blocks-study.md:104-114`,
  `:140-`);
- the shouts are C2's **bark** on the renderer's ring, along the facing
  or toward the named foe as L2's take turns it
  (`5273-steel-shouts-study.md:432-437`); "For Great Justice!" worn is
  L's **plate** under L's owner rule (`:178-186`, `:536-541`);
  "Coward!"'s fall is L's **sweep** on one foe (`:170-174`);
- the disable, the Dazed and the conditions are the renderer's: the lock
  layer, `body-conditions.ts` and the icons.

M adds only four things:

- **the feint**: A's parry alone, no edge, no bite, no stamp, for the
  two Distracting attacks, keyed on `interrupted`, with a clamp A's
  parry lacks (see [The feint's clamp](#the-feints-clamp));
- **the clinch**: Grapple, K's push, A's fall under the foe and K's
  self-fall under the Warrior, in one strike;
- **a seventh plate shape**, crossed blades, for "For Great Justice!";
- **a tenth guard shape**, the swallowtail, for Frenzied Defense.

**Slices.** The twelve split six and six, as the card suggests: M1 rows
1 to 6, **the steel**; M2 rows 7 to 12, **the stance and the voice**. See
[Slices](#slices).

## Family language

Row 0: the feint, the clinch, the seven plate shapes, the tenth guard at
2.6x.

| Role       | Hex       | Where                                                                  |
| ---------- | --------- | ---------------------------------------------------------------------- |
| steel      | `#c4ccd6` | the parry's blade, the push, the plate, the guard, the bark            |
| edge       | `#eef3f9` | the lit edges of the plate and the guard, the bark's leading edge      |
| iron       | `#4a4e58` | every outline, the plate's crossed blades, A's fall ticks              |
| iron dark  | `#262a31` | A's fall ring                                                          |
| spark      | `#fff6d6` | the parry's cross, the palm's contact, the drill's lit tick            |
| elite gold | `#d4a72c` | A's hairline on Skull Crack's edge and on the barks of the two elites  |
| shout      | `#9fdcff` | the renderer's ring and chevron, drawn here, never repainted           |
| pale steel | `#dfe7f1` | the renderer's stance band and the falls' rims, drawn here, never ours |

M ships no new hex: every colour is A's or the renderer's. The cut cast
bar, the Dazed, Crippled, Weakness and Cracked Armor cues, the lock
layer's pane and Ranger B's pin are drawn only as context.

**The four new marks.**

- **The feint**: A's parry, unchanged in shape: the foe's blade knocked
  wide, the Warrior's edge across it at the foe's hand, a six-point spark
  at the cross. Nothing at the chest and nothing on the floor: the swing
  did no harm, it stopped a hand.
- **The clinch**: K's push from the hand (H's faint lead-in, the 12 u
  ram, the palm on the near rim) without the elite's hairline, A's fall
  under the foe on its `knocked`, and K's self-fall under the Warrior on
  its own `knocked`, ticks thrown away from the foe. Both falls carry K's
  clamp.
- **The seventh plate**: L's plate on the rim (r-4.5..r-0.5, ±0.24 rad,
  at L's `rallyPlaces`), engraved with **crossed blades**, an X, apart
  from L's eye, chevrons out and in, bracket, capped bar and sawtooth: no
  other L shape crosses itself.
- **The tenth guard**: J's guard at J's three places in B's band (the two
  flanks, 0.3 rad above level, and the bottom), the **swallowtail**: a
  stud with a V cut into its outer side, lit along the two outer points.
  Apart from J's stud (square, whole), wedge (a point outward), buckler,
  bars, bell, lens, lozenge, slant and hook. Not an elite: no hairline.

**Both shapes are study-zoom reads only.** J's nine guards collapse to "a
guard" at game zoom (`5273-steel-blocks-study.md:131-136`), K's two soles
to one (`5273-steel-footing-study.md:114-120`), L's six plates to one
"under a shout" fleck (`5273-steel-shouts-study.md:145-152`). The seventh
plate and the tenth guard collapse the same way (row 15): the status icon
names the skill, as it already does. Every per-skill read M claims is at
body scale: the parry with or without a blow, the bite's height, the
falls and where they lie, the bark's way, the breaker.

### Beside boards A to L

- **The feint against A's Disarm, E's axe interrupt, I's Savage Slash and
  Ranger B's pin:** the feint is the parry and nothing else. Disarm is
  the parry over a blow (edge, bite, stamp); E's axe interrupt is the
  chop with a spark and two shards falling from the hand; Ranger B's pin
  is an arrow's shaft through the hand.
- **The clinch against K's Shove and K's self-fall:** Shove is the push
  and one fall under the foe, with the elite's hairline; K's self-fall is
  one fall under the Warrior with a heavy blow on the foe; the clinch is
  the push and a fall under each body, no hairline.
- **The seventh plate against L's six and C2's marks:** one more 4 px
  fleck on the rim, sharing L's place, L's stacking rule and L's
  clearances from C2's stitches and pennant and C's yoke and sliver.
- **The tenth guard against J's nine, B's plate and K's sole:** one more
  small shape at J's places; B's plate is four wide plates on the
  diagonals, K's sole one long plate along the bottom. None is ever worn
  with another: a stance is one at a time.

## What the frame carries

Line numbers on `origin/main` ff434ae74f. Catalog lines are
`catalog/warrior.ts`, status lines `statuses/warrior.ts`.

| skill (catalog; status)                                                     | cost, act, recharge | fields the look keys on                                                                                                                                                               | data gaps                                                                                                                                                                                                                   |
| --------------------------------------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Distracting Blow (`:155`; attack `:176-191`, effect `:197`)                 | 5e, 1/2 s, 10 s     | the foe's hit with `interrupted` (`combat-feedback.ts:408-410`); `damage` 0                                                                                                           | `damage` 0 is not `struck` (`steel-blows.ts:148-150`); `interrupt-missed` is no hit (`effects.ts:2809-2813`); the cut skill's id; the scythe splash (`:171-172`)                                                            |
| Distracting Strike (`:6088`; attack `:6105-6120`, effects `:6128-6135`)     | 5e, 1/2 s, 15 s     | as Distracting Blow; the disable is a `skill-disabled`, the lock layer's (`skill-locks.ts:191-200`)                                                                                   | the Cracked Armor test is the server's (`effects.ts:3454`); the 30 s                                                                                                                                                        |
| Skull Crack (`:4314`; attack `:4330-4345`, effects `:4354-4361`)            | 6 adr, 1/4 s, 0 s   | a struck hit with `interrupted`, `critical` (`combat-feedback.ts:369`), `applied` holding `dazed` (`effects.ts:3791-3795`)                                                            | spell or swing is on the frame only through `dazed`; an idle foe gets the blow alone; the adrenaline                                                                                                                        |
| Wild Blow (`:4698`; `losesAllAdrenaline` `:4710`, attack `:4717-4732`)      | 5e, 0 s, 8 s        | a struck hit with `critical`; `removedIds` holding the stance (`combat-feedback.ts:455-462`), read by E's `heldStance` (`steel-sweeps.ts:242`)                                        | "unblockable" (`:4723`) is on no field; the lost adrenaline is not on the wire (`wire.ts:481-483`); a miss runs no effect                                                                                                   |
| Symbolic Strike (`:6138`; attack `:6156-6176`, `bonusPer` `:6161-6165`)     | 4 adr, 0 s, 0 s     | a struck hit (`damage`, `critical`)                                                                                                                                                   | the signet count (`bar-skills`) and the bonus are amounts                                                                                                                                                                   |
| Grapple (`:6013`; `touch` `:6030`, effects `:6043-6047`)                    | 5e, 3/4 s, 8 s      | the `CastFrame`; each fallen body a hit with `knocked` (`combat-feedback.ts:406-407`, no caster check), the Warrior's at `casterFeet`; its lost stance in `removedIds` on its own hit | no damage: a body that does not fall is no hit (`canBeKnockedDown`, `effects.ts:1187`; `preventsKnockdown`, `:2825`); with both stopped nothing plays without `emptyTarget` (`:437-451`); the frame's `at` is the first hit |
| Frenzied Defense (`:3454`, effect `:3479`; `:373-379`)                      | 5e, 0 s, 10 s       | `onBody` while worn; `guardBeat` on a block or miss (`skill-signatures.ts:535`); its end                                                                                              | the 75% and the ×2 are amounts; which hit was doubled is on no frame                                                                                                                                                        |
| Flurry (`:3482`, effect `:3507`; `:380-387`)                                | 5e, 0 s, 5 s        | `onBody` while worn, `moving`, `facing`; its end                                                                                                                                      | the 33% and the 25% are amounts                                                                                                                                                                                             |
| "For Great Justice!" (`:748`, effect `:773-775`; `:174-179`)                | 5e, 0 s, 45 s       | `onCaster` (`combat-feedback.ts:501-503`); `casterApplied` (`:510`), or the shouter as a `marked` hit once it has an `onBody` (`:400-402`); `worn` (sorted, `arena-scene.ts:6252`)    | every strike is dropped (`wire.ts:481-483`)                                                                                                                                                                                 |
| "Coward!" (`:3223`; `if` `:3247-3253`)                                      | 4 adr, 0 s, 4 s     | the use (`onCaster` false); the foe's `knocked`; with `emptyTarget` (`skill-signatures.ts:471`) the foe always a `targeted` hit (`combat-feedback.ts:437-451`)                        | "moving" (`target-moving`, `effects.ts:3448-3449`) is on no frame; a standing, already-down or Balanced foe sends nothing; no `area`, so `at` is the first hit                                                              |
| "You're All Alone!" (`:3866`; `if` `:3890-3898`)                            | 5e, 0 s, 10 s       | as "Coward!"; the foe's `applied` holding `crippled` and `weakness` (`combat-feedback.ts:362`, `:403-405`)                                                                            | "alone" (`target-alone`, `effects.ts:3413-3420`, pets and spirits count) is on no frame; a foe with company sends nothing; the 8 s                                                                                          |
| "On Your Knees!" (`:5541`; `losesAllAdrenaline` `:5551`, `if` `:5566-5575`) | 6 adr, 0 s, 0 s     | the use (`onCaster`), and nothing else                                                                                                                                                | `recharge-others` pushes no event (`effects.ts:4247-4248`); the adjacency test is the server's; the adrenaline                                                                                                              |

## The twelve

Rows 1 to 12, each the swing, cast or shout, the payoff or worn, the
other case, and the end or the case left. No amount ever changes a mark;
with no attribute, nothing scales with rank.

1. **Distracting Blow.** _The swing cut a cast_: the foe is a hit with
   `interrupted` and `damage` 0. `struck` drops it, and A's Disarm parry
   runs only inside the `struck` loop (`steel-blows.ts:230-244`), so
   `DISARM` would paint nothing. The feint reads every hit. No cast look:
   a 1/2 s attack, as Disarm. _An idle foe_: `interrupt-missed`, no hit,
   nothing; no `emptyTarget`, so a whiff is the weapon pose's. _Under
   Signet of Strength_: the packet is `0 * ... + damageDelta`
   (`weapon-attack.ts:781-791`), so a small `damage` lands and the hit is
   `struck`. Still the feint and only the feint. _Blocked or missed_: no
   effect, no mark.
2. **Distracting Strike.** As Distracting Blow, one look; the skill bar
   says which. _On Cracked Armor_: the cut skill's `skill-disabled`, the
   lock layer's pane. The 30 s is never drawn.
3. **Skull Crack** (elite). A's blow: the edge with the elite's hairline,
   the stamp, the bite at head height; then the parry on `interrupted`,
   clamped as the feint is. _A spell cut_: `applied` holds `dazed`, and
   the Dazed cue is the renderer's alone (decision 4). _An idle foe_: the
   blow only. Ranger B's daze stars are drawn as the alternative and
   rejected.
4. **Wild Blow.** A's plain blow and E's crit mark on every hit (always
   `critical`). _Into a stance_: E's breaker on `removedIds`, as Whirling
   Axe (`steel-sweeps.ts:284`). _Into Frenzied Defense_: the swing lands
   (unblockable is on no field), the crit mark, the breaker, the guard's
   own plain end. _A miss_: nothing. Why the breaker here and K's plain
   end for Shove: Shove's push is no blow
   (`5273-steel-footing-study.md:164-167`), and Wild Blow is a blow. The
   two rules agree.
5. **Symbolic Strike.** A's plain blow at one weight, whatever the signet
   count. A crit is the renderer's tint; no crit mark (E's is for the
   skills that crit by rule).
6. **Grapple.** _The cast_: 3/4 s, the renderer's bar and glow, as K's
   Shove. _Both fall_: the clinch. _The Warrior in Balanced Stance, the
   foe in Frenzy_: the foe falls and its Frenzy stays (Grapple strips
   only the caster's stance); the Warrior stays up, is no hit, and its
   `removedIds` is dropped, so Balanced's own plain end plays (a strip,
   `spentBy` null), as K's Shove rule has it
   (`5273-steel-footing-study.md:252-261`). No breaker: nothing struck
   it. _Neither falls_: the push alone, through `emptyTarget`.
7. **Frenzied Defense.** _Worn_: the swallowtail at J's three places.
   _A block or miss_: J's flare on `guardBeat`. _A hit lands_: doubled,
   the bigger float, nothing more. _End_: B's fade. B's nicks are not
   drawn (decision 8, row 20).
8. **Flurry.** B's teeth with the plain steel tooth and no extra:
   `steelStance({ teeth: "tooth", elite: false })`
   (`steel-stances.ts:477`), a combination no shipped stance uses. No new
   code. At game zoom "an attack-speed stance", as Frenzy, Tiger and
   Burst of Aggression; the icon says which.
9. **"For Great Justice!".** _The shout_: the bark along the facing and
   the seventh plate on the shouter. _Worn with K's drill_: Soldier's
   Stance's teeth light under a `shout`-category status
   (`5273-steel-footing-study.md:126-130`, `:406-409`), and the plate
   beside them keeps L's rule that a lit drill has a shout mark
   (`5273-steel-shouts-study.md:201-210`). Until M2, that rule is broken
   for "For Great Justice!": the strongest reason for the plate. _With
   "Charge!"_: Charge's plate (the owner rule). _End_: C2's fade, only
   when no other plate status is left.
10. **"Coward!"** (elite). The bark toward the named foe with the
    hairline (`emptyTarget`, `targeted`), then L's sweep under it on
    `knocked`. _Standing, already down, or in Balanced Stance_: the bark
    to it only.
11. **"You're All Alone!"** (elite). The bark toward the named foe with
    the hairline, then only the renderer's Crippled and Weakness cues on
    `applied`. _With company_: the bark only. H's hamstring is drawn as
    the alternative and rejected: a blade's cut, not a shout's.
12. **"On Your Knees!".** The bark along the facing, every time, and
    nothing more. The render-only "a foe beside is down" read is drawn as
    the alternative and rejected (decision 7).

## The feint's clamp

A's parry has no clamp, and the shipped one (`parry`,
`steel-blows.ts:295-315`, used by `DISARM` and `RIDER_PARRY`) has none
either: `capped` (`fire-signatures.ts:61-66`) holds the air marks in
**time**, not in space. With the foe due north of the Warrior at melee
range, the foe's near hand lies in the Warrior's bar band, so the parry
crosses the Warrior's line (row 18 measures it). The feint keeps K's
rule instead: drawn as A draws it when its blades and its spark clear
every bar band (K's measure, r+8 up 16 u, r+7 either side); else
mirrored across the Warrior's line of swing (the foe's blade knocked
wide the other way); else stepped at full size, down by up to 9 u or up
the foe's rim by up to 24 u, 3 u at a time, plain then mirrored at each
step; else the same steps squashed toward level about its cross, K's
0.75, then 0.55, then 0.4 (the order of `TRIES`,
`steel-brawl-vocab.mjs:97-103`); left out if nothing clears, as K's
push is. The script checks every degree round the foe at 30 to 70 u: the
parry is drawn as A draws it at 43.5% of places, moved at 56.1%, and left
out at 0.3% (a foe up and to the right of the Warrior at 42-46 u, 133-144 deg). Skull Crack's parry
takes the same clamp.

## Reads apart

Rows 14 and 15, all at game zoom, 1 px/unit. Row 14, the steel: the
feint against A's Disarm, E's axe interrupt and Ranger B's pin (the
parry alone, nothing at the chest); Skull Crack against A's Headbutt and
a plain blow (the bite's height, the edge or the brow); Wild Blow
against E's Whirling Axe and K's Shove on a foe in a stance (the breaker
or the plain fade); the clinch against K's Shove and K's self-fall (two
falls, one under each body). Row 15, the voice and the stance: "Coward!"
against "None Shall Pass!" and F's knockdown (the bark's way, one fall,
nothing from the hand); "You're All Alone!" against Victory Is Mine!
(the same bark, told apart by what follows) and "On Your Knees!" against
I Meant to Do That! (along the facing, against the rise wedge off a
fallen Warrior); the seventh plate against L's six (one fleck); Frenzied
Defense against J's nine (one nub) and Flurry against Frenzy, Burst of
Aggression and K's Soldier's Stance (the tooth, the nicks, the stub, the
gold middle tooth). You Will Die is the same aimed bark with the sight
over the foe (L's row 10). At game zoom the per-skill reads that hold
are all at body scale.

## The stack

Rows 16 and 17, the card's scenes. Distracting Blow on a caster (the
feint), an idle foe (nothing) and a caster under Signet of Strength
(still the feint, no bite). A Warrior in Balanced Stance Grapples a foe
in Frenzy: the push, the foe's fall, Frenzy kept, the Warrior up and its
Balanced ending plainly. A Grapple with neither body able to fall: the
push alone, through `emptyTarget`. Wild Blow on a foe in Frenzied
Defense: the crit mark, the breaker, no block. A Warrior under "For
Great Justice!" and a neighbour's "Charge!" with Soldier's Stance: one
plate, Charge's, the teeth lit; beside it "For Great Justice!" alone:
the crossed blades, the teeth lit. "Coward!" on a running foe and a
standing one; "You're All Alone!" on a lone foe and one beside its pet;
"On Your Knees!" beside a fallen foe and beside none.

## Floors

Row 13, the kit (the feint, the clinch, the seventh plate, the tenth
guard) on the Heavenly act tone, coast wet sand, Training Ground grass
and the hall. The parry's blades, the plate and the guard keep A's iron
outline, so they read on the pale floors; the falls' iron-dark rings
with their pale rims hold on every floor; the plate is inside the body's
own disc and never touches the floor. The elite gold is the only warm
note, on the three elites only.

## Reduced motion

Row 17: one frame held, as on boards A to L. The feint is the crossed
blades at once; the clinch the push and both falls at once, the ticks
out; the flare A's guard, held; the bark C2's still bark on the
renderer's still ring at half earshot, 0.5 s
(`steel-signets.ts:595`); the plate and the guard still; every fade
skipped, as C2's is.

## Slices

- **M1, the steel** (6, rows 1 to 6): Distracting Blow, Distracting
  Strike, Skull Crack, Wild Blow, Symbolic Strike, Grapple. The feint
  (`RIDER_PARRY` on `origin/main` already paints the parry on every hit
  with `interrupted` and nothing else, `steel-blows.ts:495-509`; M1 adds
  the clamp to it), Skull Crack's blow at head height (Headbutt's
  `at: "head"`) with the hairline and the clamped parry, Wild Blow's
  crit mark and breaker (Whirling Axe's), Symbolic Strike's plain blow,
  and the clinch (`emptyTarget`, the push filtered off the Warrior's own
  hit, both falls, `hitBounds`). It needs K2 (#5617: the push, the
  self-fall and K's clamp, which `paintFall`, `steel-vocab.ts:347`,
  lacks) on `origin/main` first.
- **M2, the stance and the voice** (6, rows 7 to 12): Frenzied Defense,
  Flurry, "For Great Justice!", "Coward!", "You're All Alone!", "On Your
  Knees!". The tenth guard at J's places with J's flare, Flurry's plain
  tooth, the bark along the facing and toward the foe, the seventh plate
  and its place in the owner rule, the sweep on one foe. It needs L1
  (#5629: the plate, `rallyPlaces`, the owner rule), L2 (#5630: the bark
  toward the `targeted` hit, the sweep) and J1 (#5600: the guard places
  and the flare) on `origin/main` first. Flurry needs nothing new and may
  ship on its own if M2 waits long.

## For the renderer

Checked against `origin/main` (ff434ae74f) on 2026-12-21:
`packages/game-core/src/skills/effects.ts`, `skills/status.ts`,
`skills/statuses/warrior.ts`, `skills/catalog/warrior.ts`,
`skills/weapon-attack.ts`, `skills/activation.ts` and
`match/simulation.ts`; `packages/game-session/src/wire.ts`;
`apps/web/src/render/combat-feedback.ts`, `skill-signatures.ts`,
`shout-marks.ts`, `steel-signets.ts`, `steel-blows.ts`,
`steel-sweeps.ts`, `steel-stances.ts`, `steel-vocab.ts`,
`fire-signatures.ts`, `guard-beats.ts`, `on-body-ends.ts`,
`skill-locks.ts`, `body-conditions.ts`, `arena-scene.ts`,
`status-icons.ts` and `signatures/warrior.ts`.

Every catalog and status line in the card holds on ff434ae74f. Where it
reads otherwise: C2's shouts are at `signatures/warrior.ts:116-119` (the
card says `:115-121`); the parry is `steel-blows.ts:295-315` (the card
cites `:296-299`, its first lines); and `capped` is a time cap, not the
space clamp the card's "Skull Crack's head-height bite holds A's
`capped`" reads it as. Skull Crack's head-height bite needs no clamp: at
`head` (10 u up) with A's star it tops out near r+0.5.

- **The feint reads every hit, not `struck`.** Port `RIDER_PARRY`
  (`steel-blows.ts:495-509`) as the impact, with the clamp above. No
  `emptyTarget`. Nothing on `interrupt-missed`. Never an edge or bite,
  even when `damage > 0`. Never key on a cast bar vanishing.
- **Skull Crack** is `blowImpact({ edge: {…, elite}, bite: 1, stamp,
at: "head" }, parry)` with the clamp in `parry`; Dazed adds nothing.
- **Wild Blow** is Whirling Axe's pairing on a plain blow: E's crit mark
  on `critical`, E's breaker on a stance in `removedIds`
  (`steel-sweeps.ts:240-253`, `:284`).
- **Symbolic Strike** is `PLAIN` (`steel-blows.ts`), one weight.
- **The clinch.** `emptyTarget`, so the foe is always a `targeted` hit.
  The push starts at the hand (`casterBounds`) and paints only toward the
  `targeted` hit: the caster's own fall is a hit too, and a plain push or
  blow would swing at the Warrior (K: `5273-steel-footing-study.md:363-370`).
  A's fall under each non-caster hit with `knocked`; K's self-fall on the
  hit at `casterFeet` with `knocked`, ticks away from the `targeted` foe;
  K's clamp on both; `hitBounds` (`skill-signatures.ts:464`), since the
  self-fall lies outside `bounds` round the foe. The Warrior's lost
  stance plays its own plain end in every case: do not set
  `removalHits`. An interrupted Grapple resolves nothing (`cancelCast`,
  `effects.ts:1238-1249`), so no impact: the cast bar's stop is the
  renderer's. A Grapple on a foe already down: the Warrior still falls
  and the foe, through `emptyTarget`, takes the push alone.
- **Frenzied Defense** is J1's guard with a tenth `GuardKind`, J1's
  flare on `guardBeat`, and no nicks: `steelStance` with `nicks: false`.
  Its end is B's fade, a strip included.
- **Flurry** is `steelStance({ teeth: "tooth", elite: false })`
  (`steel-stances.ts:477`).
- **"For Great Justice!"** is `{ impact: bark(facing), onBody: rally }`
  with a seventh `RallyKind`. The rally id list becomes seven, in one
  place; `for-great-justice` sorts between `fear-me` and `retreat`, so
  it owns the plate only without `charge` or `fear-me`. The end rule is
  L's: fade only when the last worn frame holds no other of the seven
  (`5273-steel-shouts-study.md:454-460`). Owner by "first in `worn`", not
  the newest (`:536-541`).
- **"Coward!" and "You're All Alone!"** are L2's take bark with the
  hairline and `emptyTarget`, without the breath and glint; "Coward!"
  adds L2's sweep on its `knocked` hit. Their frames have no `area`, so
  `at` is the first hit; the bark rides `shoutedFrom` either way
  (`5273-steel-shouts-study.md:421-431`), boxed by `casterBounds`
  (`skill-signatures.ts:443`), as C2's (`steel-signets.ts:785-792`).
- **"On Your Knees!"** is the bark along the facing and nothing else:
  `onCaster`, `playsAtCaster`.
- **Nothing reaches r+8 over any body**, the health bar line, in any
  direction (#5549). Rows 18 and 19 ask it the hard way with each body's
  line dashed, measured as K does (r+8 up 16 u, r+7 either side,
  `5273-steel-footing-study.md:438-439`): the feint with the foe due
  north and due south; the clinch due north, due south and with a foe on
  every side at game zoom (each fall flattened, then cut); a Warrior
  facing north under four plate shouts with C2's stitches, in Frenzied
  Defense, blocking; "Coward!"'s sweep due south. The plate stays inside
  the body's edge, the guard in the band, J's flare takes only a place
  that clears every band, and the bark lies on the ground with the ring.
  The chevron at r+14 is the renderer's. A's own edge is A's: at the
  board's melee spacing its tip stays under the foe's line, and with the
  foe due north A's fan rises through the Warrior's band; that is A's to
  clamp, as #5549 did for D's chop, and M draws no blow due north.
- **Where the art sits.** Twelve entries in `signatures/warrior.ts`
  after the standing blows. The art sits on the ring and the chevrons,
  the cast bar and glow, the weapon pose and gold attack star, the crit
  tint and slide, the knockdown pose, the stance band and streaks, the
  condition cues (Dazed, Crippled, Weakness, Cracked Armor), the lock
  layer, the status icons and the floats, and paints none of them. M
  never adds a second ring and never touches the chevron.
- **Gaps, each named and cut; none added.** A "moving" flag on the hit
  ("Coward!"); an "alone" flag ("You're All Alone!"); a recharge event
  ("On Your Knees!"); an adrenaline loss event (Wild Blow, "On Your
  Knees!"); the strikes on the wire ("For Great Justice!"); a signet
  count (Symbolic Strike); an "unblockable" flag (Wild Blow); the cut
  skill's id on `ImpactHit` (the Distracting attacks, Skull Crack). And
  every amount: the +12 per signet and the 70 cap, the 33% and 25%, the
  75% and ×2, every adrenaline gained, spent or lost, the 15 s Dazed, the
  30 s disable, the 8 s conditions and shout length. No client timing
  heuristic and no client game test: the feint is never inferred from a
  cast bar stopping, "Coward!"'s fall never from motion, "You're All
  Alone!"'s payoff never from positions, "On Your Knees!"'s never from a
  snapshot of fallen neighbours.

## Decisions

1. **The feint** (open point 1): A's parry alone on every `interrupted`
   hit, read outside `struck`, never a bite, nothing on
   `interrupt-missed`, no `emptyTarget`. The two Distracting attacks
   share one look. Taken as recommended, with the clamp added (see
   [The feint's clamp](#the-feints-clamp)).
2. **The clinch** (open point 2): `emptyTarget`, K's push without the
   hairline, A's fall on the foe, K's self-fall on the Warrior, K's
   clamp, `hitBounds`; the lost stance by its own plain end.
3. **Wild Blow's strip** (open point 3): E's breaker and E's crit mark,
   as Whirling Axe. Unblockable and the lost adrenaline cut.
4. **Skull Crack's Dazed** (open point 4): the renderer's cue only.
   Ranger B's daze stars drawn (row 3) and rejected.
5. **"For Great Justice!"** (open point 5): L's plate with a seventh
   shape, the crossed blades, in the owner rule and the end rule.
6. **The aimed shouts** (open point 6): `emptyTarget` and the bark to the
   foe with the hairline on both; L's sweep for "Coward!"'s fall; only
   the renderer's cues for "You're All Alone!".
7. **"On Your Knees!"** (open point 7): the bark alone. The adjacent
   read drawn (row 12) and rejected.
8. **Frenzied Defense and Flurry** (open point 8): J's guard with a
   tenth shape and J's flare; **the nicks are dropped**. The architect
   asked: if the nicks collide with J's flank guards, say so and choose
   one. They do. J's places are fixed on screen and B's nicks turn with
   the facing (±(π/2 + 0.15), `steel-stances.ts:82`), so every nick
   crosses every guard once a turn. Measured at every tenth of a degree,
   "giving way" (each nick faded out within 0.47 rad of a place, gone at
   0.37) leaves one nick missing at 63.6% of facings and **both** missing
   from 78° to 102°, a body facing the camera, 7.0% of facings. The
   doubled damage would flicker in and out as the body turns. Row 20
   draws all three. Flurry is B's plain tooth.
9. **Weights and elites** (open point 9): every shape and weight from the
   skill or status id. The elite hairline on Skull Crack's edge and on
   the barks of "Coward!" and "You're All Alone!" only.

## Open points for the architect

- **The feint's clamp is new.** A's parry and the shipped `parry` cross
  the Warrior's bar line with the foe due north. M1 adds the clamp to the
  feint and to Skull Crack's parry. Whether it goes into the shared
  `parry`, which would fix `DISARM` and Dwarven Battle Stance's
  `RIDER_PARRY` too, is the developer's call on M1; the renderer's parry
  is levelled (`HAND_FLAT`, `steel-blows.ts:104`, `:290-293`), so its
  own search will find other places than the study's.
- **The nicks, another way.** If the doubled damage should show,
  Frenzied Defense's nicks could sit at two fixed places on the band's
  lower diagonals (π/4 and 3π/4, B's plate's places, free because a
  stance is one at a time), clear of J's three places at every facing.
  That is a new placement rule for B's nicks, so the study does not take
  it.
- **A's edge due north.** Not M's, named here because M's blows use it
  unchanged: A's fan rises through the Warrior's bar band with the foe
  due north (the renderer's `fanSide`, `steel-vocab.ts:147-`, has no
  clamp). A card for A, as #5549 was for D.

## Out of scope

- Boards A to L and their slices (#5451, #5485, #5490, #5502, #5503,
  #5524, #5525, #5538, #5539, #5549, #5553, #5554, #5573, #5574, #5588,
  #5589, #5592, #5593, #5600, #5601, #5616, #5617, and board L's, #5629
  and #5630).
- **Nothing after M in the Warrior plan:** with M, all 140 Warrior skills
  in `catalog/warrior.ts` have a study board (A to M), and #5493's plan
  is closed. A Warrior skill added later gets its own card.
- Other professions' no-attribute skills, Paragon shouts and chants, and
  Ranger shouts: their own professions' boards.
- The renderer's own pieces: the shout ring and chevron, the cast bar and
  glow, the weapon pose and attack star, the crit tint and slide, the
  knockdown pose, the stance band and streaks, condition cues, the lock
  layer, status icons and floats.
- Any game-core or wire change: a "moving" or "alone" flag, a recharge
  event, an adrenaline loss event, the strikes on the wire, a signet
  count, an "unblockable" flag, the cut skill's id on `ImpactHit`, a
  scythe splash for Distracting Blow.
- Study "intent" and adrenaline beats; sound, mechanics and game code.
  Player docs: none.
