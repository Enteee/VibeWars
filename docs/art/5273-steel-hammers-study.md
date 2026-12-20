# Hammer Mastery, the knockdowns and adjacent smashes: signature study (Warrior slice, board F)

Part of #5273. Board F opens the Warrior's Hammer Mastery line with its
eleven knockdown and adjacent smashes: Hammer Bash, Backbreaker,
Devastating Hammer, Counter Blow, Heavy Blow, Enraged Smash,
Irresistible Blow, Magehunter's Smash, Earth Shaker, Crude Swing and
Yeti Smash. It is chained on board E (the crits and sweeps,
[`5273-steel-sweeps-study.md`](5273-steel-sweeps-study.md)), which
sits on D (the wound chain,
[`5273-steel-bleeds-study.md`](5273-steel-bleeds-study.md)) and the
Strength boards A (the blows,
[`5273-steel-blows-study.md`](5273-steel-blows-study.md)), B (the
stances, [`5273-steel-stances-study.md`](5273-steel-stances-study.md))
and C (the signets and shouts,
[`5273-steel-signets-study.md`](5273-steel-signets-study.md)), and
keeps their format. The board is
[`5273-steel-hammers-study.png`](5273-steel-hammers-study.png), drawn
by `scripts/assets/5273-steel-hammers-study.mjs` from
`scripts/assets/steel-hammer-vocab.mjs`, which builds on E's
`steel-sweep-vocab.mjs`, D's `steel-axe-vocab.mjs` and A's
`steel-study-vocab.mjs`. This doc holds the reasoning and the renderer
notes.

The family's job here: **the weight is the knockdown.** Board A owns
the fall (`knocked`: the stamp closed into a ring at 2, three iron
ticks, round the renderer's lying pose) and the through (`enchantments`
on the hit: two notches on the brass ring); board E owns the crit mark
(`#fffbe8`, keyed on `critical`) and the sweep drawn from the hits.
All four stand. F replaces A's edge and D's chop, for the hammer only,
with **the smash**: a short, heavy, steep drop that lands low on the
foe's near rim as a head-print, a flat iron slab, not a bite. Every row
is a smash whose look turns on the hit's `knocked`, and F adds the one
grammar that follows from it, **the quake**: one smash that drops
several bodies, flat cracks on the floor from the target's fall to each
knocked neighbour. Between them sit the round smash (E's turn round the
Warrior, heavier, a print on each body) and the dulling (the Weakness
going on). Every look sits on top of what the renderer already draws
for a hammer attack, and none of it is repainted:

- the hammer's weapon pose, held back and up on the wind-up and down
  on the strike, and its impact shake, the hammer moved 0.7 u up and
  down every 35 ms while it is held on the foe (`weapon-pose.ts`);
- the gold star on every struck body of an attack skill
  (`body-impacts.ts`);
- the lying pose, the body on the floor for as long as
  `knockdownRemaining` says (`lying-pose.ts`, #545);
- the crit tint and slide (`combat-feedback.ts`);
- the area flash under Crude Swing and Yeti Smash: a disc at the
  Warrior in the caster's side's colour, 0.4 s;
- the condition cues: the Weakness dull weapon, the Deep Wound stain,
  the Bleeding drop (`body-conditions.ts`);
- the stance ring and its own end fade (board B), on the Warrior and
  on a guarded foe;
- the floats, "Blocked" included.

**Slices.** The eleven split in two, in board order. Slice 1 is rows 1
to 6: the single knockdowns (Hammer Bash, Backbreaker, Devastating
Hammer, Counter Blow, Heavy Blow, Enraged Smash). Slice 2 is rows 7 to
11: the block-beaters, the quake and the round smashes (Irresistible
Blow, Magehunter's Smash, Earth Shaker, Crude Swing, Yeti Smash).
Slice 1 lands the smash, the print, the elite weight and the dulling on
A's fall. Slice 2 needs the stopped smash, the through on the smash,
the quake and the round smash with its per-hit loop.

## Family language

Board A's colours, D's four and E's reuse stand. F adds no hex to the
marks: every new shape is drawn in colours the earlier boards already
own. The two greys the study's stand-in hammer uses (`#5a5a60` head,
`#d9dee6` face) are the study's, standing in for the renderer's weapon
pose, and ship nowhere.

| Role      | Hex       | Where                                                            |
| --------- | --------- | ---------------------------------------------------------------- |
| iron      | `#4a4e58` | the smash's outer line and blunt end, the head-print's slab      |
| iron dark | `#262a31` | the slab's outline and corner cracks, the quake's crack          |
| steel     | `#c4ccd6` | the smash's second line and its fill at 0.4                      |
| edge      | `#eef3f9` | the lit outer edge of the smash, the slab's lit top, the notches |
| stance    | `#dfe7f1` | A's stamp rim, now the pale rim on the quake's crack             |
| gold      | `#ffd23d` | the renderer's attack star, under every print                    |
| elite     | `#d4a72c` | A's elite gold hairline, inside the smash's lit edge             |
| dull      | `#7a8088` | D's Weakness greys, the dulling's flake cores                    |
| flake     | `#aab0b8` | D's Weakness greys, the dulling's flakes                         |
| flash     | `#fffbe8` | E's crit mark, at the print on a critted hit                     |

Five shapes, over A's fall and through and E's crit mark:

- **The smash.** The hammer's blow, drawn once per hit. A level run
  from above the Warrior's shoulder, just under its r+8 line (the heel
  11 u to the foe's side, the run out to the edge of the Warrior's bar
  column), then the hook: the head whips up past the foe's near rim
  and drops onto it, aimed at the rim 3 u below the foe's centre
  (7 u straight down from a lying body). A thick trail, 7 u wide,
  tapering from 0.55 at the heel to full at the end: a steel fill at
  0.4 outlined in iron, the outer edge drawn iron 5, steel 3, edge 1.3,
  and a blunt iron cap where the head stopped. No hook at the beard,
  no fan: thickest at the end, square there. `heavy` widens it to 9 u
  (Backbreaker, Devastating Hammer, Irresistible Blow); `elite` runs
  A's gold hairline 1.8 u inside the lit edge (every elite); `stop`
  ends it early, the blow caught on a guard (Irresistible Blow
  blocked, at 0.78). The clamp: every one of its 18 points is held out
  of both bodies' bar bands (r+8 up 16 u, the bar's width), pushed
  onto the Warrior's side of a band it would cross, so it comes in from
  the Warrior's side and never from over the foe's head (row 14).
- **The head-print.** Where the hammer landed: the renderer's gold star
  first, then a flat iron slab 9 u by 5.2 u lying across the near rim
  on the blow's line, outlined iron dark, its top edge lit (edge 1.1
  over 0.9 of the width), and two short iron-dark cracks 3.5 u long
  off its corners toward the foe's centre. A square where D's wedge is
  a triangle and E's crit mark a six-point flash. Scaled 1 on a plain
  smash, 1.25 on Backbreaker, 1.1 on Irresistible Blow, 0.9 on a
  round smash's bodies and on a fallen body. On a `knocked` hit it lies
  on the near side of the lying pose, over A's fall.
- **The dulling.** The Weakness going on (Devastating Hammer): three
  flakes thrown off the foe's weapon hand along the blow, at 3, 6.5
  and 10 u, D's `flake` discs of 1.5, 1.25 and 1 u each with a `dull`
  core of 0.7, the renderer's dull weapon about to follow. Keyed on the
  hit's `applied` holding `weakness`, never on the catalog's seconds.
- **The quake.** One smash that drops several bodies (Earth Shaker):
  from the target's feet, one flat crack to the feet of each neighbour
  whose hit carries `knocked`, starting and ending half a body out
  from each pair of feet. An iron-dark line 4 u wide, bent at three
  points by 1.1 to 1.8 u to alternate sides, with the stamp's pale rim
  (1.4 u) on its upper side and two short splits off the middle bend.
  It lies on the floor and nothing rises: rising is Earth's and Fire's
  (board A). Drawn from the hits, never from a radius: the skill has no
  `area`, there is no flash, and a neighbour that stayed up gets no
  crack. The target's own fall is A's.
- **The round smash.** One swing round the Warrior that finds several
  bodies (Crude Swing, Yeti Smash): E's whirl geometry, an ellipse at
  0.45 centred 3 u above the Warrior, from 0.5 rad before the first
  struck foe to 0.2 rad past the last, but heavier (iron 5.4, steel
  3.4, edge 1.3, the fill at 0.2) with the lit edge outside, a blunt
  end instead of E's beard, and a print at 0.9 on each body the arc
  passes. The half behind the Warrior is drawn under its body, the
  rest and the prints over it. The clamp is E's: the ellipse's height
  is capped at r+2 above the Warrior's centre, so the stroke tops out
  under its bar (row 14). The disc under it is the renderer's area
  flash, never ours.

The through on a smash is A's: the brass ring at r+3.25 stays whole,
and two lit notches 5 u long straddle the trail's entry at ±0.42 rad
(Magehunter's Smash). The fall is A's, unchanged: the stamp closed
into a ring at 2 with its three ticks, under the lying pose. The stamp
on a standing body is 1 for a plain smash and 1.4 for a heavy one.

## The eleven

Rows 1 to 11, each the wind-up, the smash, the close-up at 2.4x and
the other case. Costs, times and numbers are the catalog's at rank 12
(`catalog/warrior.ts`). All eleven are hammer attacks in melee, 0 s;
a knockdown is `KNOCKDOWN_SECONDS`, 2 s, unless said. An attack's cast
hook never draws, so every row is impact-only and the wind-up is the
renderer's hammer pose.

1. **Hammer Bash** (6 adrenaline): lose all adrenaline; if it hits,
   the target is knocked down. The smash and the fall, the board's
   baseline: the trail at 7 u hooks down onto the near rim, the hit
   carries `knocked`, A's fall goes on the floor and the print lies on
   the fallen body's near side. The body is the renderer's lying pose
   and the shake is the renderer's. On a foe already down:
   `canBeKnockedDown` is false, no `knocked-down` event, `knocked`
   stays false; the smash comes down low onto the lying body with the
   print and the 1.4 stamp, no fall. The lost adrenaline has no event:
   cut.
2. **Backbreaker** (elite, 9 adrenaline): +13 and a 4 s knockdown. The
   elite weight: the trail at 9 u with A's gold hairline inside the lit
   edge, the print at 1.25, the fall as Hammer Bash's. From the skill
   id, never from the 4 s: the lying pose lasts as long as
   `knockdownRemaining`, and that is the whole read (decision 2). On a
   foe whose stance stops knockdowns: no `knocked-down`. A spent guard
   (Steady Stance, Fleeting Stability) sends a `status-removed` and its
   ring fades, board B's plain stance end; a standing one (Balanced
   Stance, Dolyak Signet) sends nothing and its ring stays. Either way
   the heavy smash and print, no fall. Nothing says why.
3. **Devastating Hammer** (elite, 7 adrenaline): knocked down and
   Weakness for 17 s. Backbreaker's elite smash and fall, plus the
   dulling off the foe's weapon hand, keyed on the hit's `applied`
   holding `weakness`. The flakes are D's Weakness greys, so they read
   as the renderer's own cue leaving the hand, not a new mark. On a
   guarded foe: the Weakness still lands, so the smash, the print and
   the dulling, no fall. Blocked outright: no hit, the renderer's word.
4. **Counter Blow** (4 adrenaline): if it hits an attacking foe, that
   foe is knocked down. The plain smash; the fall only when `knocked`
   says so, and then the same look as Hammer Bash's: nothing marks the
   counter. "Was attacking" is the server's and is not on the frame.
   The foe was not attacking: a hit with no `knocked`, the plain smash
   and print on the standing body with the 1.0 stamp, and nothing says
   why, as board A's Bull's Strike on a foe standing still.
5. **Heavy Blow** (5 adrenaline): lose all adrenaline; on a foe with
   Weakness, knocked down and +24. The plain smash; the foe's dull
   weapon (the renderer's cue) was on it before the blow, and when the
   hit carries `knocked` the fall lands and the dull weapon lies with
   the body. The bonus is the red float's number. Not weak: a plain
   hit, no `knocked`, the smash and print on the standing body. The
   lost adrenaline has no event: cut.
6. **Enraged Smash** (elite, 5 Energy, 10 s): gain 3 strikes of
   adrenaline; on a moving foe, +34 and knocked down. The elite smash
   at plain weight, A's hairline on a 7 u trail (the elite from the
   id, the bonus from the float), and the fall from `knocked`. "Was
   moving" is the server's. The foe stood still: no `knocked`, the
   elite smash and print on the standing body. The adrenaline gained
   is `adrenaline-gained`, dropped on the wire: cut.
7. **Irresistible Blow** (5 Energy, 6 s): +17; if blocked, the target
   is knocked down and takes 17. Unblocked: the heavy smash, the print
   at 1.1 on the standing body and the 1.4 stamp, no knockdown.
   Blocked: `attack-blocked`, then the riders' `knocked-down` and
   typeless `damage` on the target, so the hit exists with `blocked`
   and `knocked`. The trail stops at 0.78 of its drop against A's
   parry (the foe's blade crossed), and the fall still lands under the
   lying pose with the print at 0.9 on it: the guard took the head,
   the weight went through, as board A's Griffon's Sweep. Both of the
   renderer's floats show. A miss draws nothing.
8. **Magehunter's Smash** (elite, 8 adrenaline): knocked down;
   unblockable on an enchanted target. The elite smash and the fall,
   plus A's through: the brass ring stays whole and two lit notches sit
   where the drop came through it. Keyed on the hit's `enchantments`
   (read from the snapshot), as board A's Magehunter Strike;
   unblockability is not on the frame, so the through is the whole
   "went through" read. An unenchanted foe: the elite smash and the
   fall, no ring, no notches. Unenchanted and blocked: no hit, nothing.
9. **Earth Shaker** (elite, 8 adrenaline): the target and all adjacent
   foes are knocked down; fails half the time under Hammer Mastery 5.
   The quake: the elite smash drops the target (A's fall), and each
   splashed hit with `knocked` gets a flat crack from the target's feet
   to its own and the full stamp under it. No `area` on the skill, so
   no flash and no ring (decision 3). The splashed hits carry no
   damage, so no floats on them. One neighbour already down (no
   `knocked-down`, no crack) and one in a knockdown-stopping stance (no
   `knocked`, no crack; its ring fades only if the guard is spent): only
   the target fell, and the row is the single smash. The failure
   (`spell-failed`, no hit) draws nothing; the Warrior's own client
   plays its sound.
10. **Crude Swing** (5 Energy, 5 s): attack all adjacent foes for +16
    each. The round smash: E's turn round the Warrior, heavier and
    blunt-ended, a print at 0.9 on each struck body, over the
    renderer's area flash (`area` on the frame, centred on the
    Warrior). The back half of the arc is drawn under the Warrior's
    body, the front half and the prints over it, with `casterBounds`
    set. Each hit its own float and its own `critical`: a crit adds
    E's mark at that print (row 13). One foe in reach: one hit, a
    short arc that passes it, one print; the flash is still the
    renderer's radius, the art only what the hits say.
11. **Yeti Smash** (6 adrenaline): lose all adrenaline; attack all
    adjacent foes, each with a condition knocked down; fails half the
    time under Hammer Mastery 5. The round smash on three: the two
    with a condition (the Bleeding drop, the dull weapon) carry
    `knocked` and get A's fall with the print on the fallen body, the
    clean one the print on its standing body, each judged alone from
    its own hit. The condition check is the server's. Failed:
    `spell-failed` on the Warrior, no hit, no `area`; the swing pose
    plays and nothing of ours draws; only the Warrior's own client
    plays the sound. The lost adrenaline has no event: cut.

## Reads apart

Row 0 at game zoom, row 13 at 1 px/unit, and the close-ups.

- **The three Warrior blows.** A's edge sweeps flat past the chest and
  bites; D's chop comes down round the shoulder and hooks at the
  beard; F's smash runs level from the shoulder, whips over and drops
  onto the near rim, low, where the others land high. Thickest at the
  end, square there, no fan.
- **The three Warrior marks on a body.** D's wedge is a triangle driven
  in at the chest; E's crit mark a six-point flash at its tip; F's
  print a flat slab across the rim, 3 u below the centre, its top edge
  lit. A crit smash carries E's mark at the print, so the two sit
  together without one becoming the other.
- **The print against the fall.** The print is on the body, on its near
  rim; the fall is on the floor round it, A's ring and ticks. A smash
  that did not knock shows the print on a standing body and no ring.
- **The quake against the area flash and the round smash.** The quake
  is lines on the floor between feet, no disc, no arc; the round smash
  is one arc at chest height round the Warrior over the renderer's
  disc. Earth Shaker never has the disc; Crude Swing and Yeti Smash
  always do.
- **The dulling against D's Weakness cue.** Three flakes in the air
  along the blow, leaving the hand, against the dull weapon the
  renderer then draws in it. The flakes are the cue's own greys.
- **The elite weights.** Backbreaker is the trail at 9 u with the
  hairline and the print at 1.25; Enraged Smash, Magehunter's Smash
  and Earth Shaker carry the hairline on the 7 u trail; Devastating
  Hammer is Backbreaker's plus the dulling.

The family's place in the set is board A's: Steel is at the chest and
on the floor behind the foe. Within the board, every mark has its own
place: the trail in the air between the two bodies, the print on the
near rim, the fall and the quake on the floor, the dulling at the
hand, the notches on the ring, the round smash at chest height round
the Warrior.

## The stack

Row 13, panel 2: an Earth Shaker from a Warrior in a Strength stance
(board B's pale ring on the Warrior) on three foes. The target wears
the renderer's Weakness (the dull weapon) and Deep Wound (the stain),
crits (E's mark at its print, under the renderer's tint and slide) and
falls under the elite smash. One neighbour was already down from an
ally's knockdown and one wears a spent knockdown guard (its ring
fading): neither has a `knocked` hit, so no crack runs to either, and
the quake is the target's fall alone. Every cue keeps its place: the
stain at the centre under the print, the dull weapon with the lying
body, the ring at r+5 round the guarded foe, the Warrior's own ring
untouched by the trail. Nothing reaches r+8 over any body.

Row 13, panel 3, is the same question at game zoom in a 4v4: a smash
dropping one foe at the left, a round smash on two at the right with
the renderer's flash under it, allies casting and standing by. Each
hammer mark stays inside its own pair, and the arc never reaches an
ally.

Row 14 is the question asked the hard way: the smash, the round smash,
the quake and the blocked smash each with the foe due north, with each
body's r+8 drawn as a dashed line. The smash's run leaves the
Warrior's bar column to the side, the hook climbs outside the foe's
band and comes back in only below it, onto the near rim: a step, not a
drop. The round smash holds E's cap and skims under the north foe, its
print staying on the near rim. The quake's cracks lie between feet and
a neighbour due north gets its crack under the target's lying body,
not through it. The blocked smash stops at 0.78 below the foe's rim,
with the fall and the print at 0.9 on the lying body.

## Floors

Row 12: the kit (a smash and print, a smash and fall, a quake on one,
a round smash on two) on the palest and darkest shipped floors.

- **Heavenly ground `#e8dfc8`** (the risk board, A): the iron-dark slab
  and the trail's iron outline carry the print and the smash; the
  stamp's dark band and the crack's dark line carry the fall and the
  quake. The pale rims are what pale steel on a pale floor cannot be,
  and may sink.
- **Wet sand `#878472`:** the slab's lit top edge sits between the two
  greys; the crack's pale rim reads over its dark line. The round
  smash's lit edge is the brightest thing in the panel, as E's whirl's
  was.
- **Training Ground grass `#353926`:** the lit edges and the stamp's
  pale rim do the work (the dark-decals rule, #5273 QA). The slab
  holds its shape against the floor by its iron stroke and lit top
  edge, which is why the slab is iron and not iron dark.
- **The hall `#3a3834`**, the darkest floor: the crack is read by its
  pale rim alone, the slab by its lit edge and the gold star under it,
  the fall by the ring's rim and the lit ticks. Nothing is lost at
  1 px/unit (row 13).

## Reduced motion

Row 13, panel 4: one frame held 300 ms, no travel, no fade, as on
boards A, D and E. The smash is a trail and a print; the fall a ring
with its ticks under the lying pose; the quake a crack between two
fallen bodies. None of it depends on movement to read. Nothing shakes
of ours, and the renderer's shake and slide are the renderer's.

## For the renderer

Checked against `origin/main` on 2026-12-20:

- `packages/game-core/src/skills/effects.ts`, `skills/types.ts` and
  `match/simulation.ts`;
- `packages/game-session/src/wire.ts`;
- `apps/web/src/render/combat-feedback.ts`, `skill-signatures.ts`,
  `cast-beats.ts`, `body-conditions.ts`, `body-impacts.ts`,
  `weapon-pose.ts`, `lying-pose.ts`, `steel-blows.ts` and
  `signatures/warrior.ts`.

- **No new wire and no render-only field.** Every look keys on a field
  the hit or the frame already carries:
  - `knocked`, set on the hit only when this strike's own
    `knocked-down` lands (combat-feedback.ts:403-404). A foe already
    down gives no event (`canBeKnockedDown`, effects.ts:1187-1189); a
    foe whose stance or status stops it gives none either: a spent guard
    (Steady Stance, Fleeting Stability, "Brace Yourself!", Balthazar's
    Pendulum) sends a `status-removed` and its ring fades, a standing
    one (Balanced Stance, Dolyak Signet, Aura and Ward of Stability)
    sends nothing and stays (effects.ts:2824-2830). All draw the plain
    smash. On Earth Shaker and Yeti Smash each
    body carries its own;
  - `critical`, from the `damage` event (combat-feedback.ts:366),
    per struck body, so a round smash may mark one print and not the
    next;
  - `applied`, holding `weakness` on Devastating Hammer's hit;
  - `enchantments`, read from the snapshot (skill-signatures.ts:328),
    for the through;
  - `blocked`, on Irresistible Blow's blocked hit, with `knocked` and
    the riders' `damage`: the melee path's `onBlocked` riders
    (weapon-attack.ts:1795), `knocked` set at combat-feedback.ts:404 and
    `blocked` put on the same hit at :480-483;
  - `targeted`, set by the client for the body named in `skill-used`
    (combat-feedback.ts:442-448), so Earth Shaker's and the round
    smashes' other foes are `targeted: false`;
  - the frame's `area`, on Crude Swing and Yeti Smash only
    (simulation.ts:6314-6321, wire.ts:506).

  Nothing keys on an amount: the bonus damage, the adrenaline lost or
  gained, the Energy, Backbreaker's 4 s and the Weakness's 17 s are
  the catalog's.

- **An attack's cast hook never draws.** `castGlow` returns nothing for
  a skill with an `attack` (cast-beats.ts:65). All eleven are attacks,
  so every look is `impact`, drawn over the strike pose.
- **The art sits on the hammer pose and shake.** `weapon-pose.ts`
  holds the hammer back and up on the wind-up and drops it on the
  strike (:142-147), and in the hold after a hammer hit moves the
  hammer, not the body, 0.7 u up and down every 35 ms (`SHAKE_UNITS`,
  :190, applied to the weapon's dy at :373-382). The body never
  moves, so the trail's heel at the shoulder is fixed; the head the
  smash ends at shakes 0.7 u either side of the blunt end, which is
  inside the trail's own 7 u width. Neither is repainted.
- **The lying pose is the body on the floor** (`lying-pose.ts`, #545),
  for as long as the snapshot's `knockdownRemaining` says. The fall is
  drawn on the floor round it, A's way, and the print on its near side
  at the hit's `at`; neither repaints the pose. Backbreaker's 4 s is
  the `knocked-down` event's `durationSeconds` (wire.ts:389-395), not
  on the hit, and is not asked for: the pose already lasts that long
  (decision 2).
- **The crit mark sits under the renderer's crit.** The renderer tints
  a critted body and slides it (combat-feedback.ts:854-857). E's mark
  is drawn at the hit's `at` by the print, so the slide carries both
  with the body; the flash's lit core is paler than the tint, so both
  read (decision 1).
- **A blocked or missed attack makes no hit,** with one exception.
  `attack-blocked` makes no hit and no impact plays, so no row sets
  `emptyTarget`. Irresistible Blow blocked is the exception: the
  riders' `knocked-down` and `damage` make the hit, with `blocked` and
  `knocked` on it, as A's Griffon's Sweep: the melee path runs the
  rule's `onBlocked` riders (weapon-attack.ts:1795), the client sets
  `knocked` from their `knocked-down` (combat-feedback.ts:404) and
  marks the same hit `blocked` (:480-483).
  `steel-blows.ts:149` keeps hits with `damage > 0` or `knocked`, so
  Earth Shaker's damageless splashed hits are kept by `knocked` alone,
  and a neighbour that stayed up (no damage, no `knocked`) is dropped,
  which is what the quake needs.
- **The conditions are the server's.** "Was attacking" (Counter Blow),
  "was moving" (Enraged Smash), "is weak" (Heavy Blow) and "has a
  condition" (Yeti Smash) are judged in `effects.ts` and are not on
  the frame. `knocked` is the whole read, and a foe that fails the
  condition gets the plain smash. Cut, no field.
- **The adrenaline is on no event.** `adrenaline-gained` is dropped on
  the wire (wire.ts:481), and the loss has no event at all. Hammer
  Bash's, Heavy Blow's and Yeti Smash's loss and Enraged Smash's gain
  are cut.
- **The failures draw nothing.** Earth Shaker and Yeti Smash at Hammer
  Mastery 4 or less send `spell-failed` on the Warrior
  (simulation.ts:6656-6670) and no hit: no impact plays, and the
  failing player's own client plays its sound
  (`audio/combat-sounds.ts:139`); nobody else hears it. Cut, no field.
- **The quake has no area.** Earth Shaker's splash is `AREA_ADJACENT`
  knockdown only, with `area` left undefined on the skill, so the
  frame carries none and the renderer draws no flash. The quake is
  drawn from the target to each hit with `knocked`, never from a ring
  sized by the constant (decision 3). An Earth Shaker that drops only
  its target is the single smash.
- **The round smashes are per-hit loops over the flash.** Crude Swing
  and Yeti Smash make one blow per adjacent foe (the area's origin is the
  caster), so the impact sees one hit per struck body, each with its own
  `critical` and `knocked`. The frame carries `area` centred on the Warrior,
  and the renderer draws its flash (combat-feedback.ts:819-831) at the
  area's centre and radius, `AREA_ADJACENT`, 40 u. The arc runs
  to the struck bodies, never to `radius`, as E's decision 5. The arc
  is centred on `casterFeet` (the frame's `caster` is the hand) and
  the impact sets `casterBounds` (skill-signatures.ts:438, #5403)
  from the hand, sized to the arc, with the back half drawn under the
  Warrior's body and the front half over it.
- **Nothing reaches r+8 over any body**, the health bar line, in any
  direction (row 14): the smash's run stays under the Warrior's r+8
  line and every point of it is held out of both bodies' bar bands
  (r+8 up 16 u), stepping round a band onto the Warrior's side, so it
  comes in from the Warrior's side and never from over the foe's head;
  the round smash's height is capped at r+2 above the Warrior's centre
  so the stroke tops out under its bar; the quake lies on the floor and
  never rises. The clamps are in the vocab, not left to layout.
- **Where the art sits.** On top of `steelBlowSignature`
  (`steel-blows.ts`), whose `struck` (:149), fall and through the
  hammer reuses, with the smash in place of the edge and the print in
  place of the bite; E's `CRIT_FLASH` at the print; under the
  renderer's crit tint and slide; beside the gold star, the lying
  pose, the condition cues, the stance ring and its fade, the area
  flash and the floats, none of which are repainted.
  `signatures/warrior.ts` has no entry for any of the eleven (the
  Warrior rows end at lacerating-chop, :117).
- **Cuts (decision 4):** the adrenaline lost and gained, the bonus
  damage, Backbreaker's length, the Weakness's seconds and the failure
  chance. All are shown by what the renderer already draws, or by
  nothing, and no field is asked for.

## Decisions

1. **The hammer crit reuses E's `#fffbe8` mark**, at the head-print
   instead of the wedge, keyed on `hit.critical` per hit. One Warrior
   crit mark serves axe and hammer; the renderer's tint and slide stay
   the renderer's.
2. **Backbreaker's 4 s is cut.** Backbreaker is told apart by its elite
   weight from the skill id (the 9 u trail, A's gold hairline, the
   print at 1.25), never by its length: the lying pose already lasts
   as long as `knockdownRemaining`, and a `knockSeconds` on the hit
   would be an amount.
3. **The quake is flat cracks from the hits, no ring.** Earth Shaker
   draws from the target's fall to each `knocked` neighbour in A's
   stamp colours, lying on the floor, nothing rising; a neighbour that
   stayed up gets nothing, and no shape is sized by `AREA_ADJACENT`.
4. **Cut:** the adrenaline loss and gain, the bonus damage,
   Backbreaker's length, the Weakness's seconds and the failure
   chance. No new field asked for.
5. **The smash replaces A's edge for the hammer and lands low.** The
   hammer's blow is a level run and a hook onto the near rim 3 u below
   the centre, blunt-ended, with a slab for a print, so a Warrior
   swapping between a Strength blow, an axe chop and a hammer smash is
   told apart at game zoom by where the blow runs and where it lands.
6. **The fall and the through are A's, the round smash E's geometry.**
   F adds no second fall and no second whirl: the hammer's weight is in
   the trail, the print and the per-hit `knocked`, not in a new shape
   under the body.

## Out of scope

- Board G, the smashes on the fallen and plain blows (Mighty Blow,
  Crushing Blow, Staggering Blow, Fierce Blow, Overbearing Smash, Belly
  Smash, Forceful Blow, Auspicious Blow, Pulverizing Smash, Renewing
  Smash, Mokele Smash).
- Strength boards A, B and C; Axe boards D and E (#5507, #5527, slices
  #5524, #5525, #5538, #5539); the other Warrior lines (Swordsmanship,
  Tactics, no attribute).
- The renderer's own pieces: the weapon pose and hammer shake, attack
  star, lying pose, crit tint and slide, condition cues, area flash,
  lock layer and floats.
- Study "intent", sound, mechanics and game code.
