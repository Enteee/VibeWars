# Axe Mastery, the wound chain: signature study (Warrior slice, board D)

Part of #5273. Board D opens the Warrior's Axe Mastery line with the
nine axe skills of the wound chain: Executioner's Strike, Eviscerate,
Dismember, Swift Chop, Decapitate, Axe Twist, Axe Rake, Agonizing Chop
and Lacerating Chop. It sits on the Strength boards A (the blows,
[`5273-steel-blows-study.md`](5273-steel-blows-study.md)), B (the
stances, [`5273-steel-stances-study.md`](5273-steel-stances-study.md))
and C (the signets and shouts,
[`5273-steel-signets-study.md`](5273-steel-signets-study.md)) and keeps
their format. The board is
[`5273-steel-bleeds-study.png`](5273-steel-bleeds-study.png), drawn by
`scripts/assets/5273-steel-bleeds-study.mjs` from
`scripts/assets/steel-axe-vocab.mjs`, which builds on board A's
`steel-study-vocab.mjs`. This doc holds the reasoning and the renderer
notes.

The family's job here: the axe must read apart from the Strength blade
at game zoom, and the wound chain needs two grammars no earlier board
has. **A wound opened** and **a wound cashed in** must each key only on
what the hit carries. Every look sits on top of what the renderer
already draws for a melee attack, and none of it is repainted:

- the axe's weapon pose (`weapon-pose.ts` swings the axe heavier than the
  sword);
- the gold star on an attack-skill hit (`body-impacts.ts`);
- the crit flash (`combat-feedback.ts`);
- the lying pose (`lying-pose.ts`);
- the condition cues: the Deep Wound stain, the Bleeding drop, the
  Weakness dull weapon and the Crippled dust (`body-conditions.ts`);
- the floats.

**Slices.** The nine split in two, in board order. Slice 1 is rows 1 to
5: the openers and the heavy chops (Executioner's Strike, Eviscerate,
Dismember, Swift Chop, Decapitate). Slice 2 is rows 6 to 9: the cash-ins
and the chop on the fallen (Axe Twist, Axe Rake, Agonizing Chop,
Lacerating Chop). Slice 1 lands the chop, the wedge, the opener and the
headsman's line. Slice 2 needs only the lodged head and its three tells,
plus the laceration.

## Family language

Board A's colours stand: edge, steel, iron, wound on stain, elite gold,
and the renderer's gold star. The axe adds four of its own:

| Role  | Hex       | Where                                                     |
| ----- | --------- | --------------------------------------------------------- |
| haft  | `#7a5a3a` | the axe's handle and the lodged haft, the one warm brown  |
| nick  | `#e5534b` | the laceration, a lighter red than the opener's `#c4242f` |
| drain | `#5a8fc4` | Decapitate's lost Energy, the client's Energy blue dimmed |
| flash | `#fffbe8` | Decapitate's fixed crit, the flash at the headsman's line |

The axe is board A's blade made short, bearded and heavy. Three shapes
make a chop:

- **The chop.** The swing, drawn once. It is a short, steep fan
  pivoting on a point 8 u above the Warrior's shoulder, so the arc comes
  down onto the foe instead of sweeping across it. It is 7 u thick at
  the heel and ends in the body on a hooked beard, 4.5 u. Board A's edge
  is a wide flat fan that runs past the foe at chest height. The two
  differ in angle, in length and in where they end, so a Warrior swapping
  between a Strength blow and an axe chop is told apart in one frame
  (row 11). `quick` shortens it, `heavy` thickens it, `elite` runs the
  gold hairline, `high` lifts the pivot 10 u more for the execution, and
  `low` brings it down onto a body on the floor.
- **The wedge.** The axe's bite. The renderer's gold star first, then an
  iron-dark wedge driven into the near rim along the chop, lit on its
  upper face. Board A's chevron goes through the body; the wedge stays
  in it.
- **The stamp.** Board A's weight, unchanged: 1 for a chop, 1.4 for the
  heavy chops, 2 (a full ring) for Decapitate's kill. Adrenaline is
  still weight, never a bigger edge.

The two grammars, each drawn only from a real frame field:

- **A wound opened** (`applied` holds `deep-wound`): **the opener**.
  Board A's gash deepened and held. A 13 u cut on the near rim along the
  chop, both lips lit and pried apart, and three dark drops thrown on
  past the body. It holds 400 ms, then fades over 200 ms. It sits on the
  rim, never at the centre. The renderer's Deep Wound cue is a round
  stain at the centre with a beating core, and it lands the same frame
  and stays for the duration. Long and on the rim against round and at
  the centre: the two never read as one mark, and the stain outlives the
  cut.
- **A wound cashed in** (the payoff's own field): **the lodged head**.
  The axe head sunk into the renderer's stain at the centre, haft out
  toward the Warrior, and then the tell that names the payoff:
  - **the twist** (`applied` holds `weakness`): a three-quarter steel
    turn round the head, ending in a lit arrowhead. Axe Twist.
  - **the rake** (`applied` holds `crippled`): three scores dragged from
    the stain down the body to a scuff on the floor. Axe Rake.
  - **the wrench** (`interrupted`): the haft levered back, two jolt ticks
    at the bend, and board A's six-point spark at the foe's hand where
    its skill or swing broke. No crossed blades: that is board A's parry, an
    attack cut short by Disarm. Agonizing Chop.

  The twist goes round, the rake goes down, the wrench goes back toward
  the Warrior: no two share a direction. Without its field, a cash-in
  is the plain chop, with no lodged head.

And three single-skill marks:

- **The laceration** (`applied` holds `bleeding`): three short
  light-red nicks across the chop's line on a fallen body. A bleed is
  many shallow cuts; the opener is one deep cut held open. The
  renderer's coral Bleeding drop falls apart from both. Lacerating
  Chop.
- **The headsman's line** (Decapitate, every hit): a level lit cut across
  the neck, between the chest and the head, with the elite gold inside
  it and a pale six-point flash at its near end. It is the crit, drawn
  as a fixed part of the look. With `dead` the line runs clean through
  the body.
- **The thread and the drain** (Decapitate). Each Weakened bystander
  gets an iron thread from the dead foe to its weapon hand, ending in a
  dull notch. Dim-blue motes falling off the Warrior's hand are the lost
  Energy.

## The nine

Rows 1 to 9, each the wind-up, the chop, the payoff and the other case.
Costs, times and numbers are the catalog's at rank 12
(`catalog/warrior.ts`). All nine are axe attacks on a single foe in
melee. An attack's cast hook never draws, so every row is impact-only
and the wind-up is the renderer's axe pose.

1. **Executioner's Strike** (7 adrenaline, 0 s): +39. The plain heavy
   chop and the baseline: the arc thickened, the wedge at 1.2, the stamp
   at 1.4. No rider. Blocked or missed: no hit, no impact, the
   renderer's word. Every row's blocked case is this one except Swift
   Chop's.
2. **Eviscerate** (elite, 8 adrenaline, 0 s): +38, Deep Wound 17 s. The
   heavy chop with the elite hairline, plus the opener. On a foe already
   wounded the server still sends `status-applied` (a refresh,
   effects.ts), so the opener plays again over the stain. That is right:
   the wound was reopened and its timer reset.
3. **Dismember** (5 adrenaline, 0 s): Deep Wound 17 s, no bonus damage.
   The chop at weight 1 and the opener: Eviscerate's look without the
   hairline and the heavy stamp. The end is the opener fading while the
   renderer's stain stays. Missed: nothing.
4. **Swift Chop** (5e, 0 s, 4 s): +16. If it is blocked, the foe takes
   16 and a Deep Wound for 20 s. Unblocked, it is the quick chop: a
   shorter, thinner arc, the wedge at 0.9, board A's stamp at 0.8.
   Blocked, the arc stops halfway on the guard and the
   opener plays anyway. The catalog's `onBlocked` sends `damage` and
   `status-applied deep-wound` on the foe, so the block makes a hit with
   `applied` holding deep-wound. The renderer's "Blocked" floats either
   way; the cut is the tell. `attack-blocked` alone makes no hit, and a
   miss makes none.
5. **Decapitate** (elite, 7 adrenaline, loses all): unblockable, always
   critical, +65, Deep Wound 17 s, and the Warrior's Energy drained. If
   the foe dies, foes nearby are Weakened 8 s.
   - The execution: the arc from the higher pivot, with the hairline,
     heavy, plus the wedge at 1.3, the opener and the headsman's line.
     The drain plays at the hand when the frame has `casterLost`.
   - The kill (`dead`): the line runs through, the stamp closes to a
     full ring, and one thread goes to each Weakened bystander. With no
     foe nearby, the kill beat plays alone.
   - Missed or dodged: no hit and no impact. Its `onFailedToHit` drain
     shows on the bar only.
6. **Axe Twist** (5 adrenaline, 0 s): on a foe with a Deep Wound, +21
   and Weakness 20 s. The chop, the lodged head, the twist. The dull
   weapon is the renderer's Weakness cue. An already Weakened foe is
   sent `status-applied` again, so the twist still plays. No Deep
   Wound: the plain chop.
7. **Axe Rake** (5 adrenaline, 0 s): on a foe with a Deep Wound, +14 and
   Crippled 15 s. The chop, the lodged head, the rake. Afterwards the
   renderer's Crippled dust trails a moving foe; ours has gone with the
   impact. No Deep Wound: the plain chop.
8. **Agonizing Chop** (6 adrenaline, 1 s): +17; on a foe with a Deep
   Wound, interrupts. One second of wind-up with the cast bar and no
   cast art. A wounded foe mid-skill or mid-swing: the chop, the lodged
   head, the wrench. A swing cut short is `attack-interrupted`
   (effects.ts:1341), which sets `interrupted` too, so the payoff never
   gates on casting. A wounded foe neither casting nor swinging gives
   `interrupt-missed` (effects.ts:2810) and no `interrupted`, so the
   plain chop plays (decision 2). A casting or swinging foe that is not
   wounded: the plain chop, and its cast or swing runs on.
9. **Lacerating Chop** (5 adrenaline, 0 s): +17; on a knocked-down foe,
   Bleeding 17 s. The axe held low over the renderer's lying pose. The
   low chop, the wedge low on the body, the laceration. No stamp: the
   weight already landed. The look keys on `applied` holding `bleeding`,
   never on `knocked`, which is set only when this strike itself knocks
   the foe down. A standing foe: the plain chop at chest height.

## Reads apart

Row 11, at 1 px/unit.

- **The Strength blow against the axe chop.** A wide flat fan past the
  foe against a short steep arc that stops in it, and a chevron against
  a wedge.
- **The renderer's wound against the opener on it.** A round stain at
  the centre against a long lit cut on the near rim.

The family's place in the set is board A's: Steel is at the chest and on
the floor behind the foe. Arcane, Holy, Fire and Earth stay where board
A put them.

Within the board, every payoff has its own place:

| Mark            | Where                      |
| --------------- | -------------------------- |
| opener          | the near rim               |
| cash-ins        | the centre, on the stain   |
| laceration      | across a body on the floor |
| headsman's line | at the neck                |
| threads         | between bodies             |
| drain           | at the Warrior's hand      |

Decapitate is the one skill that draws two at once, the opener and the
headsman's line, and they sit at different heights.

## The stack

The stack is a foe wearing all four conditions the chain deals, under
an Axe Rake from a Warrior in a Strength stance:

| On the foe or Warrior | The renderer's mark  | Where              |
| --------------------- | -------------------- | ------------------ |
| Deep Wound            | the stain            | the centre         |
| Bleeding              | the drop             | beside the feet    |
| Weakness              | the dull weapon      | the weapon hand    |
| Crippled              | the dust             | behind moving feet |
| the stance            | the pale ring at r+5 | round the Warrior  |

Each cue keeps its own place. Ours are all one-frame impacts: the rake
runs down the centre between the cues and is gone, and the lodged head
covers the stain for that one frame only. The longest-held mark is the
opener's 400 ms, on the rim, which no renderer cue uses. Nothing of ours
reaches r+8, so the health bar, the cast bar and the hex halo stay
clear.

## Floors

Row 10, the kit (a heavy chop, an opener, a twist, a laceration) on the
palest and darkest shipped floors.

- **Heavenly ground** `#e8dfc8`: board A's risk, and the iron outline
  answers it again. The wound reds and the brown haft are the darkest
  marks and read best here.
- **Wet sand** `#878472`: the stamp's band is the weight. The twist's lit
  turn separates from the sand because its iron outline sits between
  them. The light-red nicks hold on the fallen body's grey.
- **Training Ground grass** `#353926`: the dark reds sink. The opener's
  lit lips carry it, and the twist's lit arrowhead carries the cash-in
  (the dark-decals rule, #5273 QA).
- **The hall** `#3a3834`: the chop's arc is the brightest line on screen
  for its frame. The stain under the twist is darker than the floor, so
  the lodged head's steel stands out on it.

## Reduced motion

Each chop is one frame held 300 ms, no travel and no fade, as on board
A. The opener is held its 400 ms and then removed without the fade. The
cash-in is the lodged head and its tell, held the same way. The
headsman's line, the threads and the drain are stills already. Nothing
on this board shakes the camera or the body.

## For the renderer

Checked against `origin/main` on 2026-12-20:

- `packages/game-core/src/skills/effects.ts` and `match/simulation.ts`;
- `packages/game-session/src/wire.ts`;
- `apps/web/src/render/combat-feedback.ts`, `skill-signatures.ts`,
  `cast-beats.ts`, `body-conditions.ts`, `body-impacts.ts`,
  `weapon-pose.ts` and `signatures/warrior.ts`.

- **No new wire and no render-only field.** Every look keys on a field
  the hit or the frame already carries:
  - `applied`, from `status-applied` (combat-feedback.ts:288-289);
  - `interrupted`, from `interrupted` and `attack-interrupted`
    (combat-feedback.ts:335-337);
  - `dead`, read from the snapshot (`ImpactHit`, skill-signatures.ts,
    filled in arena-scene.ts);
  - `targeted`, from the `skill-used` target;
  - the frame's `casterLost`, from `energy-loss` on the caster
    (combat-feedback.ts:307-309).

  Nothing keys on an amount: the bonus damage, the durations and the
  adrenaline are the catalog's.

- **An attack's cast hook never draws.** `castGlow` returns nothing for a
  skill with an `attack` (cast-beats.ts:65-66). All nine are attacks,
  so every look is `impact`, drawn over the strike pose. Agonizing
  Chop's 1 s shows only as the cast bar.
- **A blocked or missed attack makes no hit.** `attack-blocked` makes no
  hit and no impact plays. Swift Chop is the one exception, by data and
  not by flag: its `onBlocked` sends `damage` and `status-applied
deep-wound` on the foe, which make the hit, so the opener plays on a
  block from real events. No row sets `emptyTarget`.
- **The foe's Deep Wound before the chop is not on the hit.** The server
  checks `target-has-status deep-wound`; the hit carries only the
  result. So the cash-ins key on their consequence, as board A's
  conditional blows do: Axe Twist on `applied` holding `weakness`, Axe
  Rake on `applied` holding `crippled`, Agonizing Chop on
  `interrupted`. `status-applied` is pushed after only the invulnerable
  and Hex Breaker exits (effects.ts:1652-1658), so a refresh still
  sends it and an already Weakened or Crippled foe still shows the
  payoff.
- **Agonizing Chop on a wounded foe neither casting nor swinging** gives `interrupt-missed` and
  no `interrupted`, so the plain chop plays. Decision 2 (architect):
  there is no render-only `wounded` field. The interrupt is the skill's
  only rider and the only thing it shows.
- **Lacerating Chop's knocked-down check** is the server's
  (`target-knocked-down`). The hit's `knocked` is set only when this
  strike knocks down, so the look keys on `applied` holding `bleeding`.
  The lying pose is not repainted; the wedge and the nicks sit low on
  the fallen body.
- **Adrenaline is cut.** `adrenaline-gained` is dropped from the wire
  (wire.ts:481-483), and spending makes no event. Decapitate's "lose all
  adrenaline" draws nothing. Its Energy loss shows only through
  `casterLost`, and only when the Warrior had Energy: `loseEnergy`
  pushes nothing when it takes nothing (effects.ts:811-813).
- **Decapitate.**
  - **Hit:** the drain draws at the Warrior's hand, so its `impact` sets
    `casterBounds` (#5403).
  - **Kill:** keyed on the hit's `dead`. Each Weakened bystander is a hit
    of its own with `targeted: false`, because a `status-applied` on a
    non-caster makes a hit (combat-feedback.ts:330-332). The thread runs
    from the dead foe's position to each such hit. There is never a ring
    sized by `AREA_NEARBY`, a value the frame does not carry.
  - **Missed or dodged:** no hit, so `onFailedToHit`'s drain plays
    nothing beyond the Energy bar.
- **Crits.** Each `damage` carries `crit` on the wire (wire.ts:364),
  `critical` on the client, and the renderer already tints and slides
  the crit (combat-feedback.ts:746-749). Since #5506 `ImpactHit` has
  `critical` too (skill-signatures.ts:351, set at combat-feedback.ts:296),
  which Keen Arrow's glint reads. Decapitate is `criticalWhen: "always"` in the catalog, so the
  headsman's line is drawn unconditionally without reading the flag,
  and sits over the renderer's flash without replacing it. Decision 3
  (architect): no other row draws a crit look. The general axe crit mark
  is board E's, which may reuse the headsman's flash or override it, and
  can key it on `hit.critical` as Keen Arrow does.
- **The opener against the body cue.** The renderer's Deep Wound cue is
  the stain and core at the torso centre (body-conditions.ts:537-597).
  The opener is drawn on the near rim along the chop and is gone after
  600 ms. Board A's Body Blow `gash` (`apps/web/src/render/steel-blows.ts`) is the nearest
  existing payoff: the opener is that gash lengthened, with both lips
  lit and the thrown drops. A shared helper should grow from it rather
  than sit beside it.
- **The axe in hand** is the renderer's (`weapon-pose.ts` and
  `weapon-mark-geometry.ts`). The study draws its own stand-in axe only
  so the panels read. The chop's arc and the lodged head are ours; the
  weapon itself is not repainted.
- Nothing here reaches r+8. Reduced motion holds each chop at its one
  frame for 300 ms, and the opener for its 400 ms.

## Decisions

1. **Executioner's Strike stays on D**, as the plain baseline chop the
   wound chops read against, as board A's Power Attack is. The board
   stays at nine.
2. **Agonizing Chop's payoff keys on `interrupted` only.** No new field.
3. **Decapitate's crit is drawn here** as a fixed part of its look (the
   headsman's line and its flash). The general axe crit mark is left to
   board E, which reuses the flash or overrides it and says which.

## Out of scope

- Axe board E: Keen Chop, Critical Chop, Penetrating Blow, Penetrating
  Chop, Disrupting Chop, Furious Axe, Cleave, Cyclone Axe, Triple Chop
  and Whirling Axe.
- Strength boards A, B and C, and the other Warrior lines.
- The renderer's own pieces: the weapon pose, attack star, crit flash,
  condition cues, lying pose, floats and lock layer.
- Study "intent", sound, mechanics and game code.
