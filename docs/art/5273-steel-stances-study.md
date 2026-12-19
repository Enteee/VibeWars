# Strength, the stances: signature study (Warrior slice, board B)

Part of #5273. Board B of the Warrior's Strength line: the fifteen
stances, Sprint, Rush, Enraging Charge, Bull's Charge, Charging Strike,
Battle Rage, Frenzy, Flail, Tiger Stance, Berserker Stance, Dwarven
Battle Stance, Burst of Aggression, Primal Rage, Defy Pain and Warrior's
Endurance. It extends board A's Steel language
([`5273-steel-blows-study.md`](5273-steel-blows-study.md), the blows)
from the blow to what a Warrior wears. The board is
[`5273-steel-stances-study.png`](5273-steel-stances-study.png), drawn by
`scripts/assets/5273-steel-stances-study.mjs` from
`scripts/assets/steel-stance-vocab.mjs`, which chains on board A's
`steel-study-vocab.mjs`; the doc is the reasoning and the renderer notes.

The family's job: a worn stance reads at a glance in the stance band, the
speed stances apart from the attack-speed and the defensive ones, and a
stance that ends on a hit, a miss or a skill shows that end only when it
happened. Every look sits on top of what the renderer already draws for
a body in a stance: the flat pale steel band at r+1.25 (`body-rings.ts`,
its stroke r+0.5..r+2, one band however many statuses), the three speed
streaks behind any stanced body on the move (`stanceStreak`), the weapon
pose (`weapon-pose.ts`), the lying pose and the condition cues. None of
those is repainted.

## Family language

A stance is **a mark in the band, and the place says what it does**.
Board A put Steel at the chest and on the floor behind the foe; a stance
is not a blow, so it lives where the renderer already says "stance": the
band at the feet. Only one stance is worn at a time (a new one ends the
old), so a band carries one Warrior mark at most and the marks never
fight each other. The band's top is left free: that is where the Mesmer
charms sit (`arcane-tempo.ts`, the hoop's top), so a Warrior's stance and
a Mesmer's never share a place.

| Role       | Hex       | Where                                                      |
| ---------- | --------- | ---------------------------------------------------------- |
| steel      | `#c4ccd6` | every mark's body                                          |
| edge       | `#eef3f9` | the lit leading edges of the spurs, teeth and charge       |
| iron       | `#4a4e58` | every outline, the plate, the drag                         |
| iron dark  | `#262a31` | Berserker's teeth                                          |
| wound      | `#c4242f` | the nicks                                                  |
| energy     | `#79c0ff` | the bead, and board A's glint                              |
| spark      | `#fff6d6` | the claws' tips and the spend                              |
| elite gold | `#d4a72c` | the elite's hairline on its mark                           |
| pale steel | `#dfe7f1` | the renderer's band and streaks, drawn here, never painted |

Three places make the family, and every row starts from them:

- **The stride** is speed: two steel spurs on the band's back, pointing
  the way the body goes (`moving`), the second 4.4 u behind the first.
  Standing, it folds to one short spur behind the facing. Each spur is an
  iron-outlined chevron lit on its leading edges, from r+2.5 back. The
  streaks say "a stance, moving"; the spurs say "faster".
- **The teeth** are the swing: three short teeth standing off the band's
  front, centred 0.3 rad off the weapon hand, to r+6.6. Each stance has
  its own tooth: a steel point (Frenzy, Flail, Primal Rage), a hooked
  claw lit at its tip (Tiger), an iron-dark heavy point (Berserker), a
  square hammer head (Dwarven), a stub (Burst of Aggression).
- **The plate** is the guard: four iron plates riding the band at the
  diagonals, r-0.2..r+3.8, a steel rim on their outer edge. Defy Pain.

The extras sit on those same places:

- **The charge**: a chevron out in front, stroked like board A's bite,
  pointing at the foe: the hit that ends or pays the stance. It sits
  0.8 rad round from the facing on the weapon hand's side, r+7.6..r+11,
  under the blade a Warrior holds up and clear of the bar at any facing.
  Enraging Charge's is thin steel, Bull's Charge's wide and heavy (the
  knockdown it carries), Charging Strike's lit (the bonus damage).
- **The nicks**: two dark red cuts across the band at the flanks, lit on
  one lip: the bearer takes double damage. Frenzy and Primal Rage.
- **The drag**: three iron links trailing off the band's back on the
  floor, the last the heaviest. Iron, not steel: it is weight, the
  stride's opposite. Flail.
- **The bead**: a blue diamond in a steel collar on the band's front-low
  side, past the weapon hand. Warrior's Endurance.
- **The elite's hairline**: a gold line along the elite's mark, as board
  A's on the edge.

Two beats are common to every row:

- **Taken**: a stance has no cast, so the band and the mark appear at
  once with one pale ring leaving the band, 150 ms, from the status's
  `startedAt`.
- **The end**. Run out: the mark fades with the band, 300 ms.
  **The spend**, when a use ended it: the mark is thrown forward off the
  band along `facing` with a six-point spark at the band's front, the
  band left bare, 250 ms. Replaced by another stance or stripped: the
  plain fade, as there is no event for either.

Adrenaline is not on the client's frame (the gain is dropped from the
wire and spending has no event), so Rush, Flail, Battle Rage and Defy
Pain look the same however they were paid, and every adrenaline rider on
this board is cut. Board A's rule holds: weight, never a meter.

## The fifteen

Rows 1 to 15, each taken, worn, the payoff or the end, and the other
case. Costs, times and durations are the catalog's at rank 12
(`catalog/warrior.ts`, `statuses/warrior.ts`).

1. **Sprint** (5e, 15 s): 13 s, 25% faster. The plain stride. Turning
   swings the spurs with the walk, never with the facing.
2. **Rush** (4 adrenaline): 17.6 s, 25% faster. Sprint's stride. Both do
   the same thing and nothing else, so one look is right; a second shape
   would teach a difference that is not there. The bar says which.
3. **Enraging Charge** (5e, 20 s): 13 s, 25% faster, ends on the
   bearer's melee hit, which gives 2 strikes of adrenaline. The stride and
   the thin charge. The hit ends it: the spend, from `spentBy` for an
   attack skill, from the render-only `endedBySwing` for a plain swing.
   The adrenaline is cut. No hit: the fade.
4. **Bull's Charge** (elite, 5e, 12 s): 5.8 s, 50% faster; a melee hit
   knocks a moving foe down 2 s; ends on any skill use. The elite stride
   and the heavy charge. A hit on a runner: board A's fall at the foe,
   the slam and the lying pose, from the stance's own message. A hit on a
   stander: nothing of ours. A skill used: the spend.
5. **Charging Strike** (elite, 5e, 5 s): 8.2 s, 33% faster, the next
   melee hit +66; ends on that hit or on a skill use. The elite stride
   and the lit charge. The hit: the spend, the +66 in the red float only.
   A skill used first: the spend. No hit: the fade.
6. **Battle Rage** (elite, 4 adrenaline): 17 s, 33% faster, adrenaline
   faster; ends on a non-adrenal skill. The elite stride, no charge. An
   adrenal skill: nothing of ours, the stance holds (no `status-expired`
   arrives). A non-adrenal skill: the spend, which tells a careless
   Warrior it broke. The faster adrenaline is cut.
7. **Frenzy** (5e, 4 s): 8 s, attacks 33% faster, double damage taken.
   The teeth and the nicks. Struck: a bigger red float and nothing else;
   the nicks are the read before the blow, when a foe needs it.
8. **Flail** (4 adrenaline): 12.2 s, attacks 33% faster, moves 33%
   slower. The teeth and the drag. On the move the links trail long
   along `moving`; the renderer's streaks still draw for a slowed body,
   and the drag over them says "slower".
9. **Tiger Stance** (5e, 20 s): 8.8 s, attacks 33% faster, ends on a
   miss. The claws. A hit: nothing of ours. A miss or a block: the spend,
   from `endedBySwing` for a plain swing, from `spentBy` for an attack
   skill. No miss: the fade.
10. **Berserker Stance** (10e, 10 s): 12.8 s, attacks 33% faster,
    adrenaline faster; ends on any skill use. The heavy teeth. A skill:
    the spend. The adrenaline is cut.
11. **Dwarven Battle Stance** (elite, 5e, 20 s): 9.8 s, with a hammer:
    +40 armor, attacks 33% faster, hammer attack skills interrupt. The
    hammer heads, the middle one gold-haired. A hammer attack skill's
    hit: board A's parry at the foe's hand, from the stance's own
    message, under the skill's blow. Without a hammer: the same mark, as
    the body frame has no weapon; the board says so rather than faking a
    tell.
12. **Burst of Aggression** (5e, 12 s): 8.4 s, attacks 33% faster; when
    it ends the bearer loses all adrenaline. The stubs. The end is the
    plain fade: the loss sends no event at all, so it is cut.
13. **Primal Rage** (elite, 5e, 4 s): 7.4 s, 33% faster and attacks
    33% faster, double damage taken. Every mark at once, all elite: the
    stride behind (along `moving`), the teeth in front (toward `facing`),
    the nicks at the flanks. The busiest band on the board, and none of
    its marks crosses another.
14. **Defy Pain** (elite, 5 adrenaline): 20 s, +258 maximum health, +20
    armor. The plate, gold-haired. The health is the renderer's bar,
    filling to the new maximum; the armor is a smaller red float.
15. **Warrior's Endurance** (elite, 5e, 30 s): 29 s, each melee hit
    gives 3 Energy while under 22. The bead. A hit: board A's glint at the
    hand, from the trigger's own `energy-gain`. At 22 or more: no gain, no
    message, no glint, the well full.

## Reads apart

At 1 px/unit (row 17, first panel): the stride behind, the teeth in
front, the plate all round, a Mesmer charm at the band's top. Four places
on one band, so a foe reads which kind of stance without reading the
skill. Within a kind, the elites carry the gold hairline and each
attack-speed stance its own tooth; at game zoom the kind reads and the bar
says which, as board A's two sweeps.

Apart from board A: a blow is at the chest and on the floor behind the
foe, for one frame; a stance is at the Warrior's own feet for its life.
The two share only the spend's spark and board A's payoffs reused under
the stance's own id (the fall, the parry, the glint).

## The stack

A Warrior in Frenzy, enchanted and hexed (row 17, second panel, 2.6x):
the teeth reach r+6.6 and cross the brass ring (r+2.5..r+4) once; the
brass stays whole over them and the nicks sit under it. The plate stops
at r+3.8, under the brass. The charge is the only mark past r+7, and it
sits low on the weapon side, clear of the health bar (r+8..r+12 above)
and the hex halo at every facing. The cast bar is untouched.

## Floors

Row 16, the kit (the stride on the move, Frenzy's teeth and nicks, the
plate, the bead) on the palest and darkest shipped floors.

- **Heavenly ground** `#e8dfc8`: the band itself all but vanishes. The
  iron outline carries every mark; the plates and the nicks read best,
  the bead's blue holds.
- **Wet sand** `#878472`: the iron outline is the mark, the steel a
  fill; the nicks' red is the warmest thing on the panel.
- **Training Ground grass** `#353926`: the steel and the lit edges carry
  everything; the iron plates sink and their steel rim draws them (the
  dark-decals rule, #5273 QA).
- **The hall** `#3a3834`: the family's best floor. The drag's links need
  their steel rim here, and have it.

## Reduced motion

The marks are stills already. The stride still stands out or folds, as
that is a state (`moving`), not a motion. The taking ring is cut; the
spend is one frame, the spark at the band's front, held 300 ms; the
fade is a cut. The renderer's streaks stop as they already do. Nothing
on this board shakes the camera or the body.

## Slices

The fifteen split in two, along the field they need:

- **B1, the stride** (6): Sprint, Rush, Enraging Charge, Bull's Charge,
  Charging Strike, Battle Rage. It adds the render-only `endedBySwing`
  below, which Enraging Charge and Charging Strike need.
- **B2, the teeth and the plate** (9): Frenzy, Flail, Tiger Stance,
  Berserker Stance, Dwarven Battle Stance, Burst of Aggression, Primal
  Rage, Defy Pain, Warrior's Endurance. Tiger needs `endedBySwing`, so B2
  follows B1.

## For the renderer

Checked against `origin/main` `packages/game-core/src/skills/status.ts`,
`weapon-attack.ts` and `simulation.ts`, `packages/game-session/src/wire.ts`,
`apps/web/src/render/combat-feedback.ts`, `skill-signatures.ts`,
`guard-beats.ts`, `body-rings.ts` and `arena-scene.ts` on 2026-12-19.

- **Every stance is `onBody` for its own status.** Each skill is one
  `apply-status` on the caster whose status id is the skill's
  (`warrior.sprint` puts `sprint`), so the look keys on `statusId`. The
  stride, the teeth, the plate, the charge, the nicks and the bead are
  `paintOver`, on the band, over the body and under its bars; the drag is
  `paintUnder`, on the floor. The band and the streaks stay the
  renderer's, drawn for the category (`bodyRings`, `stanceStreak`).
- **The stride keys on `moving`**, standing out along it while it is set
  and folding behind `facing` while it is `undefined`. The teeth, the
  charge, the nicks and the bead key on `facing`. The taking ring keys on
  `startedAt` (150 ms). No amount drives a look: the speed, the damage,
  the armor and the health are the catalog's, not the frame's.
- **The ends are an `end` beat** (`OnBodyEnd`). With `spentBy` set (the
  stance ended in a skill's message: Bull's Charge, Charging Strike and
  Berserker on any skill, Battle Rage on a non-adrenal one, Enraging
  Charge and Charging Strike on an attack skill's hit, Tiger on an attack
  skill's miss), the spend, 250 ms. Otherwise the 300 ms fade.
- **`endedBySwing` is the one render-only field this board needs.** A
  plain swing that ends a stance (Charging Strike's `endsAfterHits`,
  Enraging Charge's `endsWhenBearerHits`, Tiger's `endsWhenBearerMisses`)
  puts its `status-expired` in the swing's own message,
  `cause: "weapon"` (`#logWeapon`), and `SpentEnds` (`guard-beats.ts`)
  keeps only `cause: "skill"`. The event is already on the wire (`wireCombat`
  keeps `status-expired` in every message) and `combat-feedback.ts`
  already hands every message with one to `addSpentEnds`. So `SpentEnds`
  also takes a weapon message's end, held its 500 ms the same way, and
  `OnBodyFrame` gains `endedBySwing: boolean`: no wire change, no new
  event. Until it lands, a swing's end is the plain fade, never a faked
  spend.
- **Replaced and stripped are the plain fade.** A new stance ends the
  old with no event of its own (the old one's status leaves with `endsAt`
  ahead), and a strip is a `status-removed`; neither sets `spentBy` or
  `endedBySwing`, and the board does not tell them apart.
- **Bull's Charge's knockdown** is the stance's `onAttackHit` rider,
  logged as its own `cause: "skill"` message under
  `warrior.bulls-charge` with `knocked-down` on the foe
  (`applyRiders`, `weapon-attack.ts`). So the signature's `impact` plays
  board A's fall from the hit's `knocked`, after the swing's or the
  skill's message. The condition (the foe moving) is the server's: a
  stander gets no rider and no message.
- **Dwarven Battle Stance's interrupt** is the same shape: a rider message
  under `warrior.dwarven-battle-stance` with the interrupt on the foe, so
  its `impact` plays board A's parry from `interrupted`. A foe that was
  doing nothing is not interrupted: no parry, the skill's blow alone. The hammer
  condition and the armor are not on the body frame: the mark draws the
  same with any weapon, and the armor is cut.
- **Warrior's Endurance's Energy** is its `bearer-hits` trigger, logged
  under `warrior.warriors-endurance` with an `energy-gain` on the bearer
  and no hit, so the `impact` sets `energyOnly` and plays board A's glint
  at the bearer, with `casterBounds`. At its cap no gain is made and
  nothing draws.
- **Cut, with the reason:** every adrenaline effect (Enraging Charge's
  2 strikes, Battle Rage's and Berserker's faster gain, Burst of
  Aggression's loss: `adrenaline-gained` is dropped by `wireEvent` and
  the loss pushes no event, so its trigger message is empty and dropped);
  Frenzy's and Primal Rage's double damage and Defy Pain's armor (only in
  the floats); the attack speed (the swing's length is the renderer's
  `swingTotal`, which no status look reads, so the teeth hold still).
- **Board A's "stance ring at r+5" is the band at r+1.25.** Board A's
  vocabulary draws the stance as a ring at r+5 (`stanceRing`); the
  renderer's band is at r+1.25 (`STANCE_BAND_OFFSET`). This board draws
  the true band (`band` in `steel-stance-vocab.mjs`) and leaves board A's
  png as it is.
- **The speed streaks draw for every stance**, Flail's slowed body and
  Tiger's standing swing included, whenever the body moves. That is the
  renderer's cue and stays; the stride and the drag are what say faster
  and slower on top of it.
- Reduced motion: the taking ring is cut, the spend is one frame held
  300 ms, the fade is a cut; the stride's two states stay.

## Out of scope

Strength boards A (the blows, #5441) and C (the signets, shouts and
skills: Dolyak, Strength, Stamina, Endure Pain, Lion's Comfort,
Warrior's Cunning, Flourish, Rage of the Ntouka, You Will Die, I Will
Survive, I Will Avenge You, I Meant to Do That); the other Warrior lines; the renderer's band, streaks, weapon
pose, lying pose, condition cues and floats themselves; sound and
mechanics.
