# Tactics, the shouts: signature study (Warrior slice, board L)

Part of #5273. Board L is the third and last Tactics board: the eight
Tactics skills with `type: "shout"`: Watch Yourself!, "Charge!",
"Retreat!", "Shields Up!", To the Limit!, "Fear Me!", Victory Is Mine!
and "None Shall Pass!". It is chained on board K (the stances and the
blows, [`5273-steel-footing-study.md`](5273-steel-footing-study.md)), J
(the blocks, [`5273-steel-blocks-study.md`](5273-steel-blocks-study.md)),
I (the sword slashes,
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
[`5273-steel-shouts-study.png`](5273-steel-shouts-study.png), drawn by
`scripts/assets/5273-steel-shouts-study.mjs` from
`scripts/assets/steel-shout-vocab.mjs`, which builds on K's
`steel-footing-vocab.mjs` (and through it on J's, H's, G's, F's, E's,
D's, B's and A's vocabularies) and on C's `steel-signet-vocab.mjs` for
the bark, the stitches, the pennant and the breath. This doc holds the
reasoning and the renderer notes.

**The board.** `catalog/warrior.ts` has exactly 30 skills with a
top-level `attributeId: "warrior.tactics"`. J took the twelve whose own
status carries a `block`, K the ten that are neither a block nor a
shout, and L is the other eight, every one with `type: "shout"`. Four
are party shouts, whose status lands on every ally in earshot, the
shouter among them (`area: { radius: AREA_EARSHOT, origin: "caster",
affects: "allies", includesCaster: true }`): Watch Yourself! (`:445`),
"Charge!" (`:2113`), "Retreat!" (`:3902`) and "Shields Up!" (`:4199`).
Two are self shouts, whose status lands on the shouter alone: To the
Limit! (`:4791`) and "Fear Me!" (`:5446`). Two leave nothing worn:
Victory Is Mine! (`:3261`) and "None Shall Pass!" (`:5494`). None has a
signature yet. `signatures/warrior.ts` is now 157 lines (Hammer Mastery
F2, #5554, landed after the card was written): C2's four Strength shouts
are at `:114-118` and the table ends with the round smashes at
`:151-156`.

The family's job here: **the order heard.** All eight are the Warrior
giving an order the line hears, out to earshot, in one instant. Four put
the order on every hearer and leave it there for its length; two put it
on the Warrior; Victory Is Mine! takes from the foe it names; "None
Shall Pass!" throws down whoever is moving. L adds no beat where the
vocabulary already has one: the shout is C's bark on the renderer's
ring, the falls are A's fall with K's clamp, the heal is C's breath, the
Energy is A's glint, Charge's cleared Crippled is the condition's own
end, and the worn marks sit with C2's stitches and pennant on the back
of the rim, never in B's band. L adds only:

- **the rally mark**: one small steel plate on the body's own rim
  meaning "under a Warrior's shout", with a per-status shape at study
  zoom for the six shout statuses;
- **the stacking rule**: one plate per body, however many of the six it
  wears;
- **the break**: Watch Yourself! spent by its third attack, the plate
  cracking on the rim;
- **the sweep** ("None Shall Pass!"): A's fall under each knocked foe,
  K's clamp, its ticks thrown away from where the Warrior shouted;
- **the take** (Victory Is Mine!): the bark turned to the named foe,
  then the breath and the glint at the Warrior, each only when it came.

Every look sits on top of what the renderer already draws, and none of it
is repainted:

- the shout ring and the chevrons (`shout-marks.ts`: the ring
  `0x9fdcff`, 2 px, out to earshot over 0.3 s, `:14-16`, `:131-144`; a
  chevron over each body of the caster's side an event names, the
  caster included, `:58-88`, its foot at r+14 over the bar, `:157-158`);
- the cast glow's shout colour (Watch Yourself! `0x9fdcff`,
  `cast-beats.test.ts:69`; no spell cast, `attack-clock.test.ts:412`);
- the knockdown pose, the condition cues (`body-conditions.ts`), the
  speed streaks (stanced bodies only, `arena-scene.ts:6366`), the health
  bar and its `maxHealth`, the status icons (`status-icons.ts:90`,
  `:106`, `:564`, `:569`, `:601`, `:625`) and the floats;
- C2's bark, stitches, pennant and breath (`steel-signets.ts:731`,
  `:915`, `:949`), which L reuses and never redraws.

**Slices.** The eight split four and four, as the card suggests: L1 rows
1 to 4, **the party shouts**; L2 rows 5 to 8, **the self shouts and the
payoffs**. See [Slices](#slices).

## Family language

Row 0: the six rally shapes, the stacking rule at 2.6x, the sweep and
the take.

| Role       | Hex       | Where                                                                    |
| ---------- | --------- | ------------------------------------------------------------------------ |
| steel      | `#c4ccd6` | the plate, the bark                                                      |
| edge       | `#eef3f9` | the plate's lit outer edge, the bark's leading edge, the breath          |
| iron       | `#4a4e58` | every outline, the plate's engraved shapes, A's fall ticks               |
| iron dark  | `#262a31` | A's fall ring, the break's crack                                         |
| spark      | `#fff6d6` | the plate's outer edge while "Charge!" or "Retreat!" moves               |
| elite gold | `#d4a72c` | A's hairline on Charge's plate and bark and on Victory Is Mine!'s bark   |
| energy     | `#79c0ff` | A's glint (Victory Is Mine!'s Energy)                                    |
| shout      | `#9fdcff` | the renderer's ring and chevron, drawn here, never repainted             |
| pale steel | `#dfe7f1` | the renderer's stance band and A's fall rim, drawn here, never repainted |

L ships no new hex: every colour is A's or the renderer's. The Bleeding
drop, the Crippled dust, B's teeth and stride, J's guard marks, K's sole
and the Monk's pour are drawn only as context.

**The place.** The plate lies on the body's own rim, C's rim band
(r-4.5..r-0.5, `steel-signets.ts:68-69`), inside the body's edge and so
inside any stance band, ±0.24 rad wide. Its centre keeps clear of the
top (Arcane's, C's `TOP_FREE`, `:72`), of the stitches (±0.9 rad,
`:566`), of Endure Pain's wide yoke (±1.05 rad, `:75`), of C's front
sliver (the facing less 0.2 rad, ±0.5, `:76-78`) and of the pennant's
root (±0.35 rad, `:571`), each where C slides it. **The rule
(`rallyPlaces`):** the plate sits in the middle of the free run of the
rim just past C's front place, going round the positive way, and
slides with it as the body turns. When that run narrows under 0.25 rad,
the plate crossfades (smoothstep, by the run's width alone) into the
middle of the free run just behind the front place, and both places are
free throughout the fade. **It is a function of the facing alone, and
continuous** everywhere except at C's own three flips: a back straight
up (facing 90° on screen), where C's yoke, stitches and pennant change
sides; a back straight down (270°), where the pennant does; and a front
straight up (281.5°), where the sliver does. There the plate goes with
them in the same frame. No renderer state and no hysteresis are needed.
Facing jitter near a fade only nudges two opacities, so nothing flickers.

No place is continuous across those flips while also keeping all five
clearances. A search over the whole (facing, rim) grid finds that any
place that only slides needs at least two jumps of its own per turn,
beyond C's flips. The free run past the front closes near 75° and again
near 190°. The earlier search jumped there, and lead-dev measured jumps
at 75.8°, 90°, 127.2° and 270.1°. The fades replace the two own jumps.
The study script checks every tenth of a degree of facing: each place
is free, and the places move only by sliding or fading, apart from C's
flips. Row 15 turns one body through the old jump facings with the yoke,
sliver and pennant on. So the plate, the stitches, the pennant and C's
yoke and sliver can all be worn at once without touching, and the plate
never enters B's band, J's guard places or K's sole.

**The six shapes**, engraved in iron on the plate: an **eye** (Watch
Yourself!), a **chevron out** with A's gold hairline along the plate's
inner edge ("Charge!", the elite), a **chevron in** ("Retreat!"), a
**bracket** ("Shields Up!"), a **capped bar** (To the Limit!) and a
**sawtooth** ("Fear Me!"). **That is a study-zoom read only.** At game
zoom (row 10, second panel) the plate is a 4 px steel fleck on the rim
and the six shapes are 2-3 px each: they collapse to one shared "under a
shout" look. The status icon names the shout, as it already does.

**The shared beats.**

- **The bark**: C2's steel arc on the renderer's ring, riding
  `shoutedFrom`, along the shouter's facing for the six worn shouts and
  "None Shall Pass!", toward the named foe for Victory Is Mine!. The
  elite hairline on Charge's and Victory Is Mine!'s.
- **The rally mark**: the plate, worn for the status's length, drawn
  once per body (the stacking rule below).
- **The moving read** ("Charge!", "Retreat!"): the plate's outer edge lit
  spark-white while `moving`, plain while the body stands. A state at
  body scale, never the 33%.
- **The ends**: C2's 300 ms fade for a shout that runs out or is
  stripped; Watch Yourself!'s **break** when its last counted attack
  spends it: the plate cracks across its middle (an iron-dark line) and
  its halves slide 0.2 rad apart along the rim as they fade, 250 ms. No
  spark, no splinter, nothing thrown off the body.
- **The sweep**: A's fall (the stamp at 2, a full ring, three iron
  ticks) under each knocked foe, ticks thrown away from
  `shoutedFrom.at`, with K's clamp (the ring flattens to 0.75 then 0.55,
  then is cut where it would enter a bar band; each tick turns toward
  level or is left out). No bite, no edge, no lead-in.
- **The take**: the bark toward the named foe, then C's breath at the
  Warrior on `healed` and A's glint at the hand on `energy`.

**The stacking rule.** Shouts are not stances: one body may wear all six
L statuses, C2's I Will Survive! and I Will Avenge You!, board M's later
shouts and a Paragon's chants at once. The plate is drawn **once per
body**: each of the six looks paints only when its own `statusId` is the
first rally id in `OnBodyFrame.worn`, which the renderer sorts by status
id (`arena-scene.ts:6205`, `wornIds = ...sort()`), as Arcane's burdens
choose which look draws a shared ghost (`arcane-burden.ts:548-550`,
`ownerOf`). The plate takes the owner's shape. C2's stitches and pennant
are their own marks and keep their own places beside it. Row 0's second
panel and row 11's second panel draw the worst case: five rally shouts
and C2's two on one Warrior, one plate (Charge's, the first id), the
stitches and the pennant, nothing touching, nothing past the body's
edge but the pennant to r+5.

### Beside boards A to K

- **The plate against C2's stitches and pennant:** the stitches cross
  the back of the rim and the pennant stands up off it; the plate is one
  short plate on the rim beside them. Worn together they never touch.
- **The plate against B's band marks, J's guard marks and K's sole:**
  those all sit in the stance band, outside the body's edge; the plate
  is inside it, on the body's own disc. A body in a stance under a shout
  carries both, one in the band and one on the rim.
- **The plate beside K's drill:** K's drill (Soldier's Stance's teeth,
  Soldier's Speed's stride) and J's Soldier's Defense light while `worn`
  holds a status whose category is `shout` or `chant`
  (`5273-steel-footing-study.md:126-130`, `:406-409`;
  `5273-steel-blocks-study.md:425-427`). The plate is the visible half of
  that same fact for L's six, C2's stitches and pennant for C2's two. A
  lit drill therefore always has a shout mark beside it, except under a
  Paragon's chant or another profession's shout, which have no Steel
  mark (and no signature yet): that case is named, not solved. A dim
  drill never has one.
- **The sweep against F's knockdown, G's smash on the fallen and K's
  self-fall:** the sweep is a fall under the foe with nothing coming
  toward it, the bark on the ground behind; F's knockdown has the smash's
  heavy run from the hand and the print on the foe; G's smash comes down
  onto a body already lying; K's self-fall lies under the Warrior that
  struck.
- **The take against C2's You Will Die and a Monk heal:** the same bark
  toward a foe, told apart by what follows: the breath and the glint at
  the Warrior, where You Will Die puts the sight over the foe. The
  breath is three steel strokes drawn in from the shield side; a Monk
  heal is a soft gold pour from above with a ground glow.
- **The break against J's guard flare and B's spend:** the break splits
  the plate where it sits, on the rim, and fades; J's flare is a spark
  and splinters on a guard in the band; B's spend throws the stance mark
  forward off the band with a spark at its front.

## The eight

Rows 1 to 8, each the shout, worn or the payoff, the other case, and the
end or the case left. Costs, times and numbers are the catalog's at rank
12 (`catalog/warrior.ts`; statuses in `statuses/warrior.ts`). No amount
ever changes a mark. All eight are instant (`activationSeconds: 0`): no
cast bar and no `CastFrame`, so the use is the shout, as for C2's.

1. **Watch Yourself!** (4 adrenaline, 4 s, `:445`; area `:461-467`;
   effect `:476`; status `:169-173`): party, +21 armor
   (`armorModifier`) for 10 s, ending after 3 incoming attacks
   (`endsAfterAttacks`, `:172`). _The shout_: the bark along the facing
   and the eye plate on every hearer, the shouter too. _Worn_: the plate;
   each counted attack lowers `attacksLeft` (`status.ts:3027`), which is
   not on the wire, so nothing counts down. A dodge or a blind miss does
   not count (`weapon-attack.ts:594-599`) and shows nothing. _Spent_: the
   third attack's `status-expired` rides the attacker's message
   (`attackReached`, `weapon-attack.ts:600-604`), so `endedBySwing` is
   true for a plain swing and `spentBy` names an attack skill: **the
   break** (decision 3). _Run out or stripped_: the plain fade, never a
   break from `endsAt`.
2. **"Charge!"** (elite, 5e, 20 s, `:2113`; area `:2129-2135`; effects
   `:2144-2151`; status `:299-302`): party, Crippled removed
   (`remove-status`, `count: 1`), 33% faster (`moveSpeedMultiplier`) for
   11.4 s. _The shout_: the bark with the hairline, the chevron-out plate
   with the hairline on every hearer. The cleared Crippled is
   `removedIds` on that hearer's hit and plays as the Crippled cue's own
   end; no "freed" mark. _Worn_: the plate, its outer edge lit while
   `moving`. The renderer's streaks come only for a stanced body
   (`arena-scene.ts:6366`); the study draws none in their place. _End_:
   the fade.
3. **"Retreat!"** (5e, 20 s, `:3902`; area `:3918-3924`; `if`
   `:3934-3948`; status `:472-475`): party, only if an ally is dead in
   earshot (`caster-dead-ally-within`, `effects.ts:3531-3543`), 33%
   faster for 9.8 s. Charge's look with the chevron in and no hairline.
   _Nobody dead_: only the `skill-used`, so `onCaster` and no hits: the
   bark alone, with the renderer's ring and its chevron over the
   shouter. _A dead hearer_: targeting skips the dead
   (`targeting.ts:156-158`), so it gets no `status-applied`, no chevron
   and no plate.
4. **"Shields Up!"** (10e, 30 s, `:4199`; area `:4215-4221`; effect
   `:4230-4236`; status `:510-513`): party, +60 armor against
   projectiles (`conditionalArmor`, `vs-projectile`) for 9.8 s. The
   bracket plate. _An arrow it softened_: the smaller float only; the
   wire's `damage` carries the amount and the crit and nothing else
   (`wire.ts:358-365`). Cut. _End_: the fade.
5. **To the Limit!** (5e, 10 s, `:4791`; effects `:4817-4832`; status
   `:561-564`): self, one strike per foe in earshot (max 5), +50 max
   Health (`maxHealthBonus`) for 18 s. _The shout_: the bark, the capped
   bar plate on the Warrior alone (`casterApplied`, or the Warrior as a
   `marked` hit once the status has an `onBody`). The strikes are
   dropped (`adrenaline-gained`, `wire.ts:481-483`) and the bigger bar is
   `maxHealth` (`wire.ts:812`), the bar's own. Cut, both. With no foe in
   earshot, the same look. _End_: the fade.
6. **"Fear Me!"** (4 adrenaline, 4 s, `:5446`; splash `:5474-5485`;
   status `:5486-5490`, def `:661-669`): self, foes in earshot lose 5.2
   Energy (`energy-loss`), +25% melee crit chance against foes not
   moving for 12.2 s. _The shout_: the bark, the sawtooth plate on the
   Warrior alone. _The drained foes_: nothing (decision 4); without
   `energyLossHits` (`skill-signatures.ts:501`) their `energy-loss`
   makes no hit (`combat-feedback.ts:464-470`), and a foe at 0 Energy
   sends none (`loseEnergy`, `effects.ts:811-815`). _A later crit_ is
   `critical` on the Warrior's own blow and that blow's art (E's crit
   mark where it has one), not this one's. _End_: the fade.
7. **Victory Is Mine!** (elite, 5e, 10 s, `:3261`; effects
   `:3285-3306`): one foe; the Warrior gains 56.4 Health and 6.2 Energy
   per condition on it. _The shout_: **the take's bark**, toward the foe,
   with the hairline, every time (`emptyTarget`, decision 5). _The take_:
   C's breath at the Warrior on its hit with `healed`
   (`combat-feedback.ts:382-385`), A's glint at the hand on the frame's
   `energy` (`:410-411`). _No condition on the foe_: no `heal`, no
   `energy-gain` (`applyHeal`, `effects.ts:694-703`; `gainEnergy`,
   `:790-799`): the bark alone. _At full Health_: no breath, the glint
   only if the Energy came. No plate: it leaves no status.
8. **"None Shall Pass!"** (5e, 45 s, `:5494`; splash `:5520-5528`;
   `recharge-faster` `:5530-5537`): every moving foe in earshot is
   knocked down (`onlyIf: target-moving`); 6.6 s faster recharge per foe
   (max 25). _The shout_: the bark along the facing, then **the sweep**
   under each hit with `knocked` (`combat-feedback.ts:403-404`). _A
   standing foe_ is skipped by the splash; _a foe in Balanced Stance_ is
   stopped with no event (`effects.ts:2824-2830`); _a foe already down_
   is no knockdown (`canBeKnockedDown`, `effects.ts:1187-1189`, checked
   at `:2820`): none shows anything. _Nobody moving_: no hit, the bark
   at the caster. The faster recharge sends no event
   (`effects.ts:3232-3237`) and shows on the skill bar. No plate.

## Reads apart

Row 10, all at game zoom, 1 px/unit. The plate against C2's stitches
and pennant, B's plate, J's guard and K's sole, and beside the stitches
and the pennant on one body: the plate reads as "a fleck on the rim",
inside the body's edge, where B, J and K are all in the band; worn with
C2's marks it keeps its own place. The six shapes do not hold apart and
the board says so: one plate, "under a shout". The drill pairing: lit
with a plate, lit with C2's thread, dim with nothing. The sweep against
F's knockdown, G's smash on the fallen and K's self-fall: where the fall
lands, and whether anything comes toward the fallen body. The take
against You Will Die, the breath against a Monk heal, and the break
against J's flare and B's spend. At game zoom the per-skill reads that
hold are all at body scale: the bark's way (along the facing or to a
foe), the falls, the breath and the glint, the break, the moving edge's
lit and plain.

## The stack

Rows 11 and 12, the card's scene. A Warrior shouts "Charge!" with two
allies in earshot, one Crippled: the bark with the hairline, a plate on
all three, the Crippled cue's own end on the one ally. Beside it, one
Warrior under Watch Yourself!, "Shields Up!", To the Limit!, "Fear Me!"
and a neighbour's "Charge!", with C2's stitches and pennant: one plate,
Charge's, at 2 px/unit and at 1 px/unit, against the slots alternative,
whose five plates read as J's guard nubs and crowd C's front sliver.
Then Soldier's Stance under "Charge!" (K's teeth lit, the plate beside
them) against Soldier's Stance just after Victory Is Mine! (teeth dim,
no plate: Victory Is Mine! leaves no status), with I Will Survive!'s
thread and a Paragon's chant beside. Then "None Shall Pass!" on three
foes: the running one falls; the standing one and the one running in
Balanced Stance show nothing. Row 12: "Retreat!" with nobody dead (the
ring, the chevron over the shouter and the bark only); an ally's Watch
Yourself! breaking on the third blow of a plain swing (`endedBySwing`);
and where the frame's `at` lies (the shouter for a party shout, the
first fallen foe for "None Shall Pass!"), the bark on `shoutedFrom`
either way.

## Floors

Row 9, the kit (a hearer's plate, five shouts and C2's two on one
Warrior, the sweep, the take) on the Heavenly act tone, coast wet sand,
Training Ground grass and the hall. The plate is iron-outlined steel on
the body's own dark disc, so the floor never touches it and it reads the
same on every floor. A's fall ring is iron-dark with a pale rim, so it
holds on every floor; the bark carries its iron outline on the pale
floors and its steel face on the dark ones. The elite gold is the only
warm note.

## Reduced motion

Row 12: one frame held, as on boards A to K. The plate is still and the
moving edge a state; the bark is C2's still bark on the renderer's still
ring at half earshot, held 0.5 s (`steel-signets.ts:595`,
`shout-marks.ts:139-141`); the sweep is the fall at once, the ticks out;
the take is the breath mid-way and the glint; the break is the cracked
plate, held, then gone; the fade is skipped, as C2's is
(`steel-signets.ts:925-929`).

## Slices

- **L1, the party shouts** (4, rows 1 to 4): Watch Yourself!, "Charge!",
  "Retreat!", "Shields Up!". The bark on each (a `bark` kind along the
  facing, the hairline for Charge), the plate as `onBody` on every
  hearer with the place rule, the stacking rule (the owner from `worn`)
  and its end rule, the moving edge, Watch Yourself!'s break. It needs
  nothing that is not on `origin/main`: C2's bark, stitches, pennant and
  breath (`steel-signets.ts`) have shipped.
- **L2, the self shouts and the payoffs** (4, rows 5 to 8): To the
  Limit!, "Fear Me!", Victory Is Mine!, "None Shall Pass!". The plate on
  the Warrior alone, the take (`emptyTarget`, the bark toward the foe,
  C's breath, A's glint) and the sweep (A's fall from
  `shoutedFrom.at`, K's clamp, `hitBounds`). It needs L1's plate and
  stacking rule on `origin/main` first, and K's clamp: the renderer's
  `paintFall` (`steel-vocab.ts:347`) has none yet, so L2 either follows
  K2 or ships the clamp itself.

## For the renderer

Checked against `origin/main` (e0184321ea) on 2026-12-21:

- `packages/game-core/src/skills/effects.ts`, `skills/status.ts`,
  `skills/statuses/warrior.ts`, `skills/catalog/warrior.ts`,
  `skills/weapon-attack.ts`, `skills/targeting.ts` and
  `match/simulation.ts`;
- `packages/game-session/src/wire.ts`;
- `apps/web/src/render/combat-feedback.ts`, `skill-signatures.ts`,
  `shout-marks.ts`, `steel-signets.ts`, `steel-blows.ts`,
  `steel-vocab.ts`, `guard-beats.ts`, `on-body-ends.ts`,
  `body-rings.ts`, `arena-scene.ts`, `arcane-burden.ts`,
  `status-icons.ts` and `signatures/warrior.ts`.

Every catalog and status line in the card holds on e0184321ea. Notes
where it drifted or reads otherwise: `signatures/warrior.ts` is 157
lines, C2's shouts at `:114-118` and the last rows at `:151-156` (the
card says 142, `:105-111` and `:136-141`); the "already down" test is `canBeKnockedDown` (`effects.ts:1187-1189`)
called at `:2820`; the card's `:2819` is the line before. Board K is not
on `origin/main` yet (PR #5610); its doc lines here are from that
branch.

- **The hearers are hits, the impact is the bark.** A shout status with
  no `onBody` makes each hearer but the shouter a hit
  (`combat-feedback.ts:400-402`) and puts the shouter's in
  `casterApplied` (`:507`). Once L gives the six an `onBody`, every
  hearer is a `marked` hit, the shouter included (`:396-399`, no caster
  check). The impact paints only the bark, once, at `shoutedFrom`; it
  never paints per hit. The per-hearer read is the plate and the
  renderer's chevron.
- **The frame's `at` for a party shout is the shouter, not a hearer.**
  The four party shouts have an `area` with `origin: "caster"`, so their
  log entry carries `area` at the shouter's position and earshot radius
  (`simulation.ts:6317-6324`), and the impact frame's `at` is that area
  centre and `radius` earshot (`arena-scene.ts:5203-5206`), not the
  first hit. The card's worry that `at` may be any hearer holds only for
  "None Shall Pass!" and Victory Is Mine! (no `area`), whose `at` is the
  first hit. The bark reads `shoutedFrom` (pinned on the strike's first
  frame, `arena-scene.ts:5212-5215`; `skill-signatures.ts:414-415`) and
  is boxed by `casterBounds` (`:443`), as C2's is
  (`steel-signets.ts:785-792`), so `at` never moves it.
- **The bark kinds.** `bark(shout)` takes `"die" | "survive" | "avenge" |
"meant"` (`steel-signets.ts:592`), and `barkWay` turns to a foe only
  for `"die"` (`:618-625`). L adds a kind along the facing for the six
  worn shouts and "None Shall Pass!", and a kind toward the `targeted`
  hit for Victory Is Mine!, without the sight. C2's `paintBark` has no
  hairline; L adds an `elite` flag for "Charge!" and Victory Is Mine!.
- **The plate's owner.** `OnBodyFrame.worn` is every status id on the
  body, sorted by id (`arena-scene.ts:6205`; the frame at `:6231`). Each
  of the six looks paints only when its `statusId` is the first of the
  six in `worn` (`arcane-burden.ts:548-550` is the same pattern). The
  card's recommendation, the **newest** shout's shape, is not readable:
  a look sees only its own `startedAt` (`skill-signatures.ts:528`,
  `arena-scene.ts:6226`), never another status's. A per-status start
  list on the frame would be a render-only field and a developer's
  card; not wanted, since the shapes collapse at game zoom anyway
  (decision 2).
- **The plate's place is a pure function of the facing.** Port
  `rallyPlaces` (`scripts/assets/steel-shout-vocab.mjs`): one place, or two
  with shares that sum to 1 across a fade. Paint the plate at each place,
  at alpha times its share. It needs no per-body state. It jumps only
  where C's own marks do, so it adds no flicker of its own (see The
  place, and row 15).
- **The plate's end with others still worn.** An end beat is painted
  from the look's last worn frame (`on-body-ends.ts:53-75`, `:85-90`;
  `arena-scene.ts:6264-6283`), whose `worn` still holds the other
  shouts. The fade plays **only when that `worn` holds no other of the
  six**: otherwise the next owner takes the plate on the next frame and
  a fade would draw a second plate. The break always plays, owner or
  not: it is a fact about Watch Yourself!.
- **Watch Yourself!'s break.** `attackReached` pushes `status-expired`
  into the attacker's events (`weapon-attack.ts:600-604`; called at
  `:1438`, `:1495`, `:1730`, `:1779` and for arrows at
  `simulation.ts:10270`, `:10356`). `SpentEnds.add` reads a `skill` or a
  `weapon` message's `status-expired` (`guard-beats.ts:160-171`), so the
  end frame carries `spentBy` (an attack skill) or `endedBySwing` (a
  plain swing or arrow) for 0.5 s (`SPENT_END_SECONDS`, `:139`;
  `arena-scene.ts:6279-6280`). Break on either; fade otherwise. Never
  from `endsAt`. `attacksLeft` is on no frame.
- **"Charge!" and "Retreat!".** `OnBodyFrame.moving`
  (`skill-signatures.ts:519`) lights the edge. The cleared Crippled is
  `removedIds` on the hearer's hit (`combat-feedback.ts:452-460`); the
  shouter's lands only because the plate makes it a `marked` hit. Do
  not draw streaks: they are the renderer's, stanced bodies only.
- **"Retreat!" with nobody dead.** `onCaster`
  (`combat-feedback.ts:497-499`) with no hits plays the bark at the
  caster (`playsAtCaster`, `:214-222`). Never key on `fallen`: it is
  compass range on the caster's layer (`strikeInSnapshot`, `:519-542`),
  not the server's earshot test (`effects.ts:3531-3543`).
- **Victory Is Mine!.** `emptyTarget` (`skill-signatures.ts:471`) adds
  the foe as a hit (`combat-feedback.ts:434-442`) and marks it
  `targeted` (`:443-448`), so the impact plays with nothing taken, as
  C2's You Will Die (`steel-signets.ts:794-796`). The breath keys on the
  caster's hit with `healed`, as `BREATH` does (`:949-971`); the glint
  on the frame's `energy`, as `paintGlint` does
  (`steel-blows.ts:361-378`), with `casterBounds`. `firstCondition`
  (`skill-signatures.ts:334-339`) is not used.
- **"None Shall Pass!".** Each knocked foe is a hit with `knocked`
  (`combat-feedback.ts:403-404`). `RIDER_FALL` (`steel-blows.ts:481-492`)
  already paints a fall under each knocked hit, from the caster's feet
  (`swingOf`, `:141-145`); the sweep throws its ticks from
  `shoutedFrom.at` instead, so a Warrior that has stepped since still
  reads as the source, and adds K's clamp, which `paintFall`
  (`steel-vocab.ts:347`) lacks. The fallen foes lie past `bounds` round
  the first: `hitBounds` (`skill-signatures.ts:464`, culled per hit at
  `:744`).
- **"Fear Me!".** No `energyLossHits`: the impact is the bark alone.
- **Dead hearers.** No target, no event, no chevron, no plate
  (`targeting.ts:156-158`). A hearer out of line of sight is no target
  either.
- **Nothing reaches r+8 over any body**, the health bar line, in any
  direction (#5549). Rows 13 and 14 ask it the hard way with each body's
  line dashed, measured as K does (r+8 up 16 u, r+7 either side,
  `5273-steel-footing-study.md:438-439`). The plate stays inside the
  body's edge; C2's pennant tops out at r+5. The sweep's fall is K's
  clamped fall: with the foe due north it flattens to clear the
  Warrior's line; with a running foe on every side most of each ring is
  cut, and that is the rule working. The bark lies on the ground with
  the renderer's ring. The chevron at r+14 is the renderer's and is not
  L's to move. The breath reaches r+9 from the centre on the shield
  side (`steel-signets.ts:584-587`), under the Warrior's own line.
- **Where the art sits.** Eight entries in `signatures/warrior.ts`
  after the round smashes: the four party shouts and the two self shouts
  as `{ impact: bark(...), onBody: rally(...) }`, Victory Is Mine! as
  the take's impact, "None Shall Pass!" as the bark and the sweep. The
  art sits on the ring and the chevrons, the cast glow, the knockdown
  pose, the condition cues, the streaks, the health bar and its
  `maxHealth`, the status icons and the floats, and paints none of them.
- **Cuts and gaps**, each named, none added: an "arrow softened" flag on
  `damage` ("Shields Up!"); `attacksLeft` on the snapshot (Watch
  Yourself!'s count); the strikes on the wire (To the Limit!); a
  recharge event ("None Shall Pass!"); a per-status start list on
  `OnBodyFrame` (the newest shout's shape); the speed streaks for
  unstanced bodies; the drained foes ("Fear Me!", kept to the bark);
  every adrenaline and crit-chance beat; and every amount: the armor,
  the 33%, the +50, the Health and Energy, the strike and condition and
  fallen counts, the shout lengths.

## Decisions

1. **The rally mark** (open point 1): one shared plate on the rim beside
   C2's stitches, six shapes at study zoom, kept clear of C2's stitches
   and pennant, C's yoke and sliver, B's band, J's guards and K's sole.
   At 1 px/unit the six collapse to one "under a shout" plate and the
   icon names the shout. Taken as recommended: the shapes cost nothing.
2. **The stacking rule** (open point 2): one plate per body however many
   of the six it wears, in the shape of the **first in `worn`** (sorted
   by id), not the newest: the newest is not on any frame. The fade
   plays only when no other of the six is left. The slots alternative is
   drawn (row 11) and rejected: five plates read as J's nubs and crowd
   C's sliver. C2's stitches and pennant stay their own marks.
3. **Watch Yourself!'s break** (open point 3): the plate cracks and its
   halves slide apart on `spentBy` or `endedBySwing`; the plain fade on
   running out or a strip. No `endsAt` guess, no new field.
4. **"Fear Me!"'s drained foes** (open point 4): cut; the bark only. The
   alternative (`energyLossHits`, a faint mote per drained foe) is drawn
   in row 6 and left open.
5. **The take** (open point 5): `emptyTarget`, the bark toward the named
   foe every time, then C's breath on `healed` and A's glint on
   `energy`, and nothing more without them.
6. **The sweep** (open point 6): A's fall under each knocked foe, ticks
   away from `shoutedFrom.at`, no lead-in, K's clamp, `hitBounds`.
7. **Weights and elites** (open point 7): every shape from the status or
   skill id. The elite hairline on "Charge!" (its bark and its plate)
   and Victory Is Mine! (its bark) only. "Charge!" and "Retreat!" share
   one look apart from the shape. No weight varies: a shout has no blow.

## Open points for the architect

- **First in `worn` instead of the newest.** The card recommends the
  newest shout's shape; no frame carries it, so the study takes the
  first by id. The alternative is a render-only start list on
  `OnBodyFrame`; recommended against, since the shapes do not hold
  apart at game zoom.
- **The plate's place moves round the rim, continuously.** C's own marks
  (yoke, sliver, pennant) slide with the facing and fill different arcs,
  so no fixed angle works: one would collide with C's sliver for a
  north-facer and with the yoke for a south-facer. The plate slides in
  the run past the front and crossfades to the run behind it where that
  run closes (near 75° and 190°). It changes sides only at C's own flips
  (90°, 270°, 281.5°). With all five clearances, nothing better exists
  (see The place). If the two fades read badly in motion, the other way
  out is to let the plate overlap C's sliver, a Strength elite's mark.
  Dropping that clearance leaves at most one jump of its own.
- **The moving edge.** The card asks for "lit or leaning while moving";
  the study lights the plate's outer edge spark-white. K's drill also
  uses a spark tick for "lit", but in the band's front, not on the rim.
  Drop it if the plate alone is wanted.
- **Other shouts and chants.** K's drill lights under any `shout` or
  `chant`, including a Paragon's chant and a Ranger's shout, which have
  no Steel mark. The plate is Steel's; a later Paragon study must stay
  off the rim plate's place or share it on purpose. Board M's four
  shouts may reuse the plate and the bark.

## Out of scope

- Boards A to K and their slices (#5451, #5485, #5490, #5502, #5503,
  #5524, #5525, #5538, #5539, #5549, #5553, #5554, #5573, #5574, #5588,
  #5589, #5592, #5593, #5600, #5601, and board K's, not yet cut).
- No attribute M (12): Distracting Blow, "For Great Justice!",
  "Coward!", Frenzied Defense, Flurry, "You're All Alone!", Skull Crack,
  Wild Blow, "On Your Knees!", Grapple, Distracting Strike, Symbolic
  Strike. M's four shouts may reuse L's plate and bark there.
- Paragon shouts and chants, and Ranger shouts: their own professions'
  boards.
- Any game-core or wire change: an "arrow softened" flag on `damage`,
  `attacksLeft` on the snapshot, strikes on the wire, a recharge event,
  a per-status start list on `OnBodyFrame`, the speed streaks for
  unstanced bodies.
- The renderer's own pieces: the shout ring and chevron, the cast glow,
  the knockdown pose, condition cues, speed streaks, the health bar,
  status icons and floats.
- Study "intent" and adrenaline beats, sound, mechanics and game code.
  Player docs: none.
